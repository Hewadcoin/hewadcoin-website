-- Align the member leaderboard API with its TOP 500 UI label.
CREATE OR REPLACE FUNCTION private.hwc_member_leaderboard(p_category text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (select auth.uid());
  v_category text := lower(btrim(coalesce(p_category, '')));
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING errcode = '42501';
  END IF;
  IF v_category NOT IN ('stake', 'referral', 'hewad') THEN
    RAISE EXCEPTION 'Invalid leaderboard category.' USING errcode = '22023';
  END IF;

  WITH eligible_profiles AS (
    SELECT p.id AS user_id,
      coalesce(nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'HEWAD Member') AS display_name,
      p.created_at
    FROM public.profiles p
    WHERE lower(coalesce(p.account_status, '')) NOT IN ('suspended', 'banned')
  ),
  position_metrics AS (
    SELECT sp.user_id,
      count(*) FILTER (WHERE sp.deleted_at IS NULL)::integer AS total_positions,
      count(*) FILTER (
        WHERE sp.status = 'active' AND sp.deleted_at IS NULL
          AND NOT coalesce(sp.admin_blocked, false)
          AND NOT coalesce(sp.admin_restricted, false)
          AND sp.matures_at::date >= current_date
      )::integer AS active_positions,
      coalesce(sum(sp.principal) FILTER (
        WHERE sp.status = 'active' AND sp.deleted_at IS NULL
          AND NOT coalesce(sp.admin_blocked, false)
          AND NOT coalesce(sp.admin_restricted, false)
          AND sp.matures_at::date >= current_date
      ), 0)::numeric AS staked_coins,
      min(sp.matures_at) FILTER (
        WHERE sp.status = 'active' AND sp.deleted_at IS NULL
          AND NOT coalesce(sp.admin_blocked, false)
          AND NOT coalesce(sp.admin_restricted, false)
          AND sp.matures_at::date >= current_date
      ) AS upcoming_date
    FROM public.staking_positions sp
    WHERE sp.asset = 'HDC'
    GROUP BY sp.user_id
  ),
  profit_metrics AS (
    SELECT payout.user_id,
      coalesce(sum(payout.hdc_amount) FILTER (WHERE payout.status = 'paid'), 0)::numeric AS total_profit
    FROM public.staking_profit_payouts payout
    GROUP BY payout.user_id
  ),
  referral_metrics AS (
    SELECT p.user_id,
      count(child.id) FILTER (WHERE lower(coalesce(child.account_status, '')) NOT IN ('suspended', 'banned'))::integer AS invited_members,
      count(child.id) FILTER (
        WHERE lower(coalesce(child.account_status, '')) = 'active'
          AND EXISTS (
            SELECT 1 FROM public.staking_positions active_sp
            WHERE active_sp.user_id = child.id AND active_sp.asset = 'HDC'
              AND active_sp.status = 'active' AND active_sp.deleted_at IS NULL
              AND NOT coalesce(active_sp.admin_blocked, false)
              AND NOT coalesce(active_sp.admin_restricted, false)
              AND active_sp.matures_at::date >= current_date
          )
      )::integer AS active_members,
      count(child.id) FILTER (
        WHERE lower(coalesce(child.account_status, '')) NOT IN ('suspended', 'banned')
          AND lower(coalesce(child.kyc_status, '')) IN ('approved', 'verified')
      )::integer AS verified_members,
      count(child.id) FILTER (
        WHERE lower(coalesce(child.account_status, '')) IN ('active', 'approved', 'verified')
      )::integer AS score_active_referrals
    FROM eligible_profiles p
    LEFT JOIN public.profiles child ON child.referred_by = p.user_id AND child.id <> p.user_id
    GROUP BY p.user_id
  ),
  commission_paid AS (
    SELECT cp.leader_id AS user_id, coalesce(sum(cp.amount), 0)::numeric AS received_commission
    FROM public.referral_commission_payments cp
    GROUP BY cp.leader_id
  ),
  commission_pending AS (
    SELECT s.leader_id AS user_id,
      coalesce(sum(greatest(s.commission_amount - s.paid_amount, 0)), 0)::numeric AS remaining_commission
    FROM public.referral_commission_schedules s
    WHERE s.status = 'active'
    GROUP BY s.leader_id
  ),
  legacy_commission AS (
    SELECT c.user_id, coalesce(sum(c.amount), 0)::numeric AS legacy_commission
    FROM (
      SELECT x.referrer_id AS user_id, x.commission_amount AS amount
      FROM public.simple_referral_commissions x
      UNION ALL
      SELECT x.ambassador_id AS user_id, x.commission_amount AS amount
      FROM public.ambassador_commissions x
    ) c
    GROUP BY c.user_id
  ),
  members AS (
    SELECT p.user_id, p.display_name, p.created_at,
      coalesce(sm.staked_coins, 0)::numeric AS staked_coins,
      coalesce(sm.total_positions, 0)::integer AS total_positions,
      coalesce(sm.active_positions, 0)::integer AS active_positions,
      coalesce(pm.total_profit, 0)::numeric AS total_profit,
      sm.upcoming_date,
      coalesce(rm.invited_members, 0)::integer AS invited_members,
      coalesce(rm.active_members, 0)::integer AS active_members,
      coalesce(rm.verified_members, 0)::integer AS verified_members,
      coalesce(rm.score_active_referrals, 0)::integer AS score_active_referrals,
      coalesce(w.staked_hwc, 0)::numeric AS hewad_staked,
      coalesce(cp.received_commission, 0)::numeric AS received_commission,
      coalesce(cn.remaining_commission, 0)::numeric AS remaining_commission,
      (coalesce(cp.received_commission, 0) + coalesce(cn.remaining_commission, 0))::numeric AS total_commission,
      coalesce(lc.legacy_commission, 0)::numeric AS legacy_commission
    FROM eligible_profiles p
    LEFT JOIN public.wallets w ON w.user_id = p.user_id
    LEFT JOIN position_metrics sm ON sm.user_id = p.user_id
    LEFT JOIN profit_metrics pm ON pm.user_id = p.user_id
    LEFT JOIN referral_metrics rm ON rm.user_id = p.user_id
    LEFT JOIN commission_paid cp ON cp.user_id = p.user_id
    LEFT JOIN commission_pending cn ON cn.user_id = p.user_id
    LEFT JOIN legacy_commission lc ON lc.user_id = p.user_id
  ),
  maxima AS (
    SELECT coalesce(max(hewad_staked), 0)::numeric AS max_staked,
      coalesce(max(score_active_referrals), 0)::numeric AS max_active_referrals,
      coalesce(max(legacy_commission), 0)::numeric AS max_commission
    FROM members
  ),
  scored AS (
    SELECT m.*,
      round((
        CASE WHEN x.max_staked > 0 THEN (m.hewad_staked / x.max_staked) * 40 ELSE 0 END
        + CASE WHEN x.max_active_referrals > 0 THEN (m.score_active_referrals::numeric / x.max_active_referrals) * 35 ELSE 0 END
        + CASE WHEN x.max_commission > 0 THEN (m.legacy_commission / x.max_commission) * 25 ELSE 0 END
      ), 8)::numeric AS hewad_score
    FROM members m CROSS JOIN maxima x
  ),
  eligible_members AS (
    SELECT * FROM scored s
    WHERE CASE
      WHEN v_category = 'stake' THEN s.staked_coins > 0
      WHEN v_category = 'referral' THEN s.invited_members > 0
      ELSE true
    END
  ),
  ranked AS (
    SELECT row_number() OVER (
      ORDER BY
        CASE WHEN v_category = 'stake' THEN staked_coins END DESC NULLS LAST,
        CASE WHEN v_category = 'referral' THEN invited_members END DESC NULLS LAST,
        CASE WHEN v_category = 'referral' THEN total_commission END DESC NULLS LAST,
        CASE WHEN v_category = 'referral' THEN active_members END DESC NULLS LAST,
        CASE WHEN v_category = 'hewad' THEN hewad_score END DESC NULLS LAST,
        CASE WHEN v_category = 'hewad' THEN hewad_staked END DESC NULLS LAST,
        CASE WHEN v_category = 'hewad' THEN score_active_referrals END DESC NULLS LAST,
        CASE WHEN v_category = 'hewad' THEN legacy_commission END DESC NULLS LAST,
        created_at ASC, user_id ASC
    ) AS rank_no, e.*
    FROM eligible_members e
  ),
  shaped AS (
    SELECT r.rank_no,
      jsonb_build_object(
        'user_id', r.user_id,
        'rank', r.rank_no, 'name', r.display_name,
        'staked_coins', r.staked_coins,
        'hewad_staked', r.hewad_staked,
        'score_active_referrals', r.score_active_referrals,
        'hewad_commission', r.legacy_commission,
        'total_positions', r.total_positions,
        'active_positions', r.active_positions,
        'total_profit', r.total_profit,
        'upcoming_date', r.upcoming_date,
        'invited_members', r.invited_members,
        'active_members', r.active_members,
        'verified_members', r.verified_members,
        'total_commission', r.total_commission,
        'received_commission', r.received_commission,
        'remaining_commission', r.remaining_commission,
        'hewad_score', r.hewad_score
      ) AS member_json
    FROM ranked r
  )
  SELECT jsonb_build_object(
    'category', v_category,
    'total_members', (SELECT count(*) FROM ranked),
    'top_members', coalesce((
      SELECT jsonb_agg(s.member_json ORDER BY s.rank_no)
      FROM shaped s WHERE s.rank_no <= 500
    ), '[]'::jsonb),
    'my_rank', (
      SELECT s.member_json
      FROM shaped s JOIN ranked r ON r.rank_no = s.rank_no
      WHERE r.user_id = v_uid
    )
  ) INTO v_result;

  RETURN v_result;
END
$function$
;
