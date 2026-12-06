-- Include every account that has a referral code in Referral Members,
-- even when the account has not invited anyone yet.
CREATE OR REPLACE FUNCTION public.hwc_admin_referral_all_members(
  p_search text DEFAULT NULL::text,
  p_level smallint DEFAULT NULL::smallint
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE v_result jsonb;
BEGIN
  IF NOT public.admin_mgmt_has_permission('referral_management') THEN
    RAISE EXCEPTION 'Referral management permission required.';
  END IF;

  WITH RECURSIVE tree AS (
    SELECT p.id AS member_id,p.referred_by AS leader_id,1::integer AS level_no,
           ARRAY[p.id]::uuid[] AS path
      FROM public.profiles p
     WHERE p.referred_by IS NOT NULL
    UNION ALL
    SELECT t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      FROM tree t
      JOIN public.profiles parent ON parent.id=t.leader_id
     WHERE t.level_no<COALESCE((SELECT max(level_no) FROM public.referral_levels),5)
       AND parent.referred_by IS NOT NULL
       AND NOT(parent.id=ANY(t.path))
  ),
  depths AS (
    SELECT member_id,max(level_no)::smallint AS referral_depth
      FROM tree GROUP BY member_id
  ),
  network AS (
    SELECT leader_id,count(DISTINCT member_id)::integer AS total_network_referrals
      FROM tree GROUP BY leader_id
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(x)
    ORDER BY x.total_network_referrals DESC,x.direct_referrals DESC,x.created_at DESC),'[]'::jsonb)
    INTO v_result
    FROM (
      SELECT p.id AS user_id,p.first_name,p.last_name,p.referral_code,u.email,
        p.referred_by AS leader_id,
        trim(COALESCE(lp.first_name,'')||' '||COALESCE(lp.last_name,'')) AS leader_name,
        lu.email AS leader_email,
        COALESCE(d.referral_depth,0)::integer AS level_no,
        p.account_status,p.created_at,
        (SELECT count(*)::integer FROM public.profiles child WHERE child.referred_by=p.id) AS direct_referrals,
        COALESCE(n.total_network_referrals,0) AS total_network_referrals,
        (SELECT count(*)::integer FROM public.staking_positions sp
          WHERE sp.user_id=p.id AND sp.asset='HDC' AND sp.status='active'
            AND sp.deleted_at IS NULL AND NOT sp.admin_blocked AND NOT sp.admin_restricted) AS active_positions,
        COALESCE((SELECT sum(sp.principal) FROM public.staking_positions sp
          WHERE sp.user_id=p.id AND sp.asset='HDC' AND sp.status='active'
            AND sp.deleted_at IS NULL AND NOT sp.admin_blocked AND NOT sp.admin_restricted),0) AS active_staked_hdc,
        COALESCE((SELECT sum(cp.amount) FROM public.referral_commission_payments cp
          WHERE cp.leader_id=p.id),0) AS paid_commission,
        COALESCE((SELECT sum(GREATEST(cs.commission_amount-cs.paid_amount,0))
          FROM public.referral_commission_schedules cs
          WHERE cs.leader_id=p.id AND cs.status='active'),0) AS pending_commission
      FROM public.profiles p
      JOIN auth.users u ON u.id=p.id
      LEFT JOIN public.profiles lp ON lp.id=p.referred_by
      LEFT JOIN auth.users lu ON lu.id=p.referred_by
      LEFT JOIN depths d ON d.member_id=p.id
      LEFT JOIN network n ON n.leader_id=p.id
      WHERE p.referral_code IS NOT NULL
        AND (p_level IS NULL OR COALESCE(d.referral_depth,0)=p_level)
        AND (
          NULLIF(trim(COALESCE(p_search,'')),'') IS NULL
          OR lower(COALESCE(u.email,'')) LIKE '%'||lower(trim(p_search))||'%'
          OR lower(COALESCE(p.referral_code,'')) LIKE '%'||lower(trim(p_search))||'%'
          OR lower(COALESCE(p.first_name,'')||' '||COALESCE(p.last_name,'')) LIKE '%'||lower(trim(p_search))||'%'
        )
      ORDER BY COALESCE(n.total_network_referrals,0) DESC,
        (SELECT count(*) FROM public.profiles child WHERE child.referred_by=p.id) DESC,
        p.created_at DESC
      LIMIT 1000
    ) x;
  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.hwc_admin_referral_all_members(text,smallint) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.hwc_admin_referral_all_members(text,smallint) TO authenticated;