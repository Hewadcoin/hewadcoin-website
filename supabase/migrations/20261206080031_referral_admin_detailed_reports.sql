-- Expand the existing referral admin reporting without changing staking or ambassador logic.
-- Supports dynamically configured referral levels and preserves all existing commission records.

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leaders(
  p_search_type text DEFAULT 'email'::text,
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
  counts AS (
    SELECT t.leader_id,
      count(DISTINCT t.member_id)::integer AS total_referrals,
      count(DISTINCT t.member_id) FILTER (
        WHERE m.account_status='active' AND EXISTS (
          SELECT 1 FROM public.staking_positions sp
           WHERE sp.user_id=m.id AND sp.asset='HDC' AND sp.status='active'
             AND sp.deleted_at IS NULL AND NOT sp.admin_blocked AND NOT sp.admin_restricted
        )
      )::integer AS active_referrals
    FROM tree t JOIN public.profiles m ON m.id=t.member_id
    GROUP BY t.leader_id
  ),
  per_level AS (
    SELECT leader_id,level_no,count(DISTINCT member_id)::integer AS member_count
      FROM tree GROUP BY leader_id,level_no
  ),
  level_totals AS (
    SELECT leader_id,jsonb_object_agg(level_no::text,member_count) AS level_counts
      FROM per_level GROUP BY leader_id
  ),
  paid AS (
    SELECT leader_id,sum(amount) AS total_commission
      FROM public.referral_commission_payments GROUP BY leader_id
  ),
  pending AS (
    SELECT leader_id,sum(GREATEST(commission_amount-paid_amount,0)) AS pending_commission
      FROM public.referral_commission_schedules
     WHERE status='active'
     GROUP BY leader_id
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(x)
    ORDER BY x.total_referrals DESC,(x.total_commission+x.pending_commission) DESC,x.active_referrals DESC,x.created_at DESC),'[]'::jsonb)
    INTO v_result
    FROM (
      SELECT p.id AS user_id,
        trim(COALESCE(p.first_name,'')||' '||COALESCE(p.last_name,'')) AS full_name,
        u.email,p.referral_code,c.total_referrals,c.active_referrals,
        COALESCE(lt.level_counts,'{}'::jsonb) AS level_counts,
        COALESCE(pa.total_commission,0) AS total_commission,
        COALESCE(pe.pending_commission,0) AS pending_commission,
        COALESCE(lc.earnings_blocked,false) AS earnings_blocked,p.created_at
      FROM counts c
      JOIN public.profiles p ON p.id=c.leader_id
      JOIN auth.users u ON u.id=p.id
      LEFT JOIN level_totals lt ON lt.leader_id=p.id
      LEFT JOIN paid pa ON pa.leader_id=p.id
      LEFT JOIN pending pe ON pe.leader_id=p.id
      LEFT JOIN public.referral_leader_controls lc ON lc.user_id=p.id
      WHERE NULLIF(trim(COALESCE(p_search,'')),'') IS NULL
        OR (lower(COALESCE(p_search_type,'email'))='email'
            AND lower(COALESCE(u.email,'')) LIKE '%'||lower(trim(p_search))||'%')
        OR (lower(COALESCE(p_search_type,'email')) IN ('referral','referral_code')
            AND lower(COALESCE(p.referral_code,'')) LIKE '%'||lower(trim(p_search))||'%')
        OR (lower(COALESCE(p_search_type,'email')) IN ('name','full_name')
            AND lower(trim(COALESCE(p.first_name,'')||' '||COALESCE(p.last_name,''))) LIKE '%'||lower(trim(p_search))||'%')
      ORDER BY c.total_referrals DESC,
        COALESCE(pa.total_commission,0)+COALESCE(pe.pending_commission,0) DESC,
        c.active_referrals DESC,p.created_at DESC
      LIMIT 200
    ) x;

  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_blocked_leaders()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.admin_mgmt_has_permission('referral_management') THEN
    RAISE EXCEPTION 'Referral management permission required.';
  END IF;

  WITH RECURSIVE tree AS (
    SELECT p.id AS member_id,p.referred_by AS leader_id,1::integer AS level_no,
           ARRAY[p.id]::uuid[] AS path
      FROM public.profiles p WHERE p.referred_by IS NOT NULL
    UNION ALL
    SELECT t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      FROM tree t JOIN public.profiles parent ON parent.id=t.leader_id
     WHERE t.level_no<COALESCE((SELECT max(level_no) FROM public.referral_levels),5)
       AND parent.referred_by IS NOT NULL AND NOT(parent.id=ANY(t.path))
  ),
  counts AS (
    SELECT t.leader_id,count(DISTINCT t.member_id)::integer AS total_referrals
      FROM tree t GROUP BY t.leader_id
  ),
  paid AS (
    SELECT leader_id,sum(amount) AS total_commission
      FROM public.referral_commission_payments GROUP BY leader_id
  ),
  pending AS (
    SELECT leader_id,sum(GREATEST(commission_amount-paid_amount,0)) AS pending_commission
      FROM public.referral_commission_schedules
     WHERE status='active' GROUP BY leader_id
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(x)
    ORDER BY x.total_referrals DESC,x.total_commission DESC,x.created_at DESC),'[]'::jsonb)
    INTO v_result
    FROM (
      SELECT p.id AS user_id,
        trim(COALESCE(p.first_name,'')||' '||COALESCE(p.last_name,'')) AS full_name,
        u.email,p.referral_code,c.total_referrals,
        COALESCE(pa.total_commission,0) AS total_commission,
        COALESCE(pe.pending_commission,0) AS pending_commission,
        true AS earnings_blocked,p.created_at
      FROM counts c
      JOIN public.profiles p ON p.id=c.leader_id
      JOIN auth.users u ON u.id=p.id
      JOIN public.referral_leader_controls lc ON lc.user_id=p.id AND lc.earnings_blocked
      LEFT JOIN paid pa ON pa.leader_id=p.id
      LEFT JOIN pending pe ON pe.leader_id=p.id
      ORDER BY c.total_referrals DESC,COALESCE(pa.total_commission,0) DESC,p.created_at DESC
      LIMIT 500
    ) x;
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leader_history(
  p_user_id uuid,
  p_limit integer DEFAULT 500
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.admin_mgmt_has_permission('referral_management') THEN
    RAISE EXCEPTION 'Referral management permission required.';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',cp.id,
    'leader_id',cp.leader_id,
    'staker_id',cp.staker_id,
    'staker_name',trim(COALESCE(sp.first_name,'')||' '||COALESCE(sp.last_name,'')),
    'position_id',cp.staking_position_id,
    'level',cp.level_no,
    'date',cp.payment_date,
    'amount',cp.amount,
    'transaction_id',cp.wallet_transaction_id
  ) ORDER BY cp.payment_date DESC,cp.created_at DESC),'[]'::jsonb)
  INTO v_result
  FROM (
    SELECT * FROM public.referral_commission_payments
     WHERE leader_id=p_user_id
     ORDER BY payment_date DESC,created_at DESC
     LIMIT GREATEST(1,LEAST(COALESCE(p_limit,500),1000))
  ) cp
  LEFT JOIN public.profiles sp ON sp.id=cp.staker_id;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.hwc_admin_referral_leader_history(uuid,integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.hwc_admin_referral_leader_history(uuid,integer) TO authenticated;
