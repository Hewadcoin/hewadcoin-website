-- Expand admin leader search to identifiers actually exposed in the Referral Leaders UI.
-- This replaces only the admin report RPC; it does not modify referral or staking calculations.
CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leaders(
  p_search_type text DEFAULT 'name'::text,
  p_search text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_result jsonb;
  v_type text := lower(coalesce(nullif(trim(p_search_type),''),'name'));
  v_term text := lower(trim(coalesce(p_search,'')));
BEGIN
  IF NOT public.admin_mgmt_has_permission('referral_management') THEN
    RAISE EXCEPTION 'Referral management permission required.';
  END IF;

  WITH RECURSIVE tree AS (
    SELECT p.id AS member_id, p.referred_by AS leader_id, 1::integer AS level_no,
           ARRAY[p.id]::uuid[] AS path
    FROM public.profiles p
    WHERE p.referred_by IS NOT NULL
    UNION ALL
    SELECT t.member_id, parent.referred_by, t.level_no + 1, t.path || parent.id
    FROM tree t
    JOIN public.profiles parent ON parent.id = t.leader_id
    WHERE t.level_no < coalesce((SELECT max(level_no) FROM public.referral_levels),5)
      AND parent.referred_by IS NOT NULL
      AND NOT (parent.id = ANY(t.path))
  ),
  counts AS (
    SELECT t.leader_id,
           count(DISTINCT t.member_id)::integer AS total_referrals,
           count(DISTINCT t.member_id) FILTER (
             WHERE m.account_status = 'active'
               AND EXISTS (
                 SELECT 1 FROM public.staking_positions sp
                 WHERE sp.user_id = m.id AND sp.asset = 'HDC'
                   AND sp.status = 'active' AND sp.deleted_at IS NULL
                   AND NOT sp.admin_blocked AND NOT sp.admin_restricted
               )
           )::integer AS active_referrals
    FROM tree t
    JOIN public.profiles m ON m.id = t.member_id
    GROUP BY t.leader_id
  ),
  paid AS (
    SELECT leader_id, sum(amount) AS total_commission
    FROM public.referral_commission_payments
    GROUP BY leader_id
  ),
  pending AS (
    SELECT leader_id,
           sum(GREATEST(coalesce(commission_amount,0) - coalesce(paid_amount,0),0)) AS pending_commission
    FROM public.referral_commission_schedules
    WHERE status = 'active'
    GROUP BY leader_id
  )
  SELECT coalesce(
    jsonb_agg(to_jsonb(x) ORDER BY x.active_referrals DESC, x.total_commission DESC, x.created_at DESC),
    '[]'::jsonb
  )
  INTO v_result
  FROM (
    SELECT p.id AS user_id,
           trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,'')) AS full_name,
           u.email,
           p.mobile_number,
           p.country,
           p.card_number::text AS card_number,
           kyc.national_id_number AS national_id_number,
           p.referral_code,
           c.total_referrals,
           c.active_referrals,
           coalesce(pa.total_commission,0) AS total_commission,
           coalesce(pe.pending_commission,0) AS pending_commission,
           coalesce(lc.earnings_blocked,false) AS earnings_blocked,
           p.created_at
    FROM counts c
    JOIN public.profiles p ON p.id = c.leader_id
    JOIN auth.users u ON u.id = p.id
    LEFT JOIN paid pa ON pa.leader_id = p.id
    LEFT JOIN pending pe ON pe.leader_id = p.id
    LEFT JOIN public.referral_leader_controls lc ON lc.user_id = p.id
    LEFT JOIN LATERAL (
      SELECT ka.national_id_number
      FROM public.kyc_applications ka
      WHERE ka.user_id = p.id
      ORDER BY ka.updated_at DESC NULLS LAST, ka.created_at DESC
      LIMIT 1
    ) kyc ON true
    WHERE v_term = ''
       OR (v_type = 'name' AND lower(trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,''))) LIKE '%' || v_term || '%')
       OR (v_type IN ('verification','id','tazkira','national_id') AND lower(coalesce(kyc.national_id_number,'')) LIKE '%' || v_term || '%')
       OR (v_type IN ('card','card_number') AND lower(coalesce(p.card_number::text,'')) LIKE '%' || v_term || '%')
       OR (v_type = 'email' AND lower(coalesce(u.email,'')) LIKE '%' || v_term || '%')
       OR (v_type IN ('phone','mobile') AND lower(coalesce(p.mobile_number::text,'')) LIKE '%' || v_term || '%')
       OR (v_type IN ('referral','referral_code') AND lower(coalesce(p.referral_code,'')) LIKE '%' || v_term || '%')
    ORDER BY c.active_referrals DESC, coalesce(pa.total_commission,0) DESC, p.created_at DESC
    LIMIT 100
  ) x;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.hwc_admin_referral_leaders(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hwc_admin_referral_leaders(text,text) TO authenticated;
