-- Member-facing Top 500 Leaderboards.
-- Read-only authenticated RPCs. Public output contains ranking metrics only;
-- no email, phone, referral code, wallet balances, or internal user identifiers.

create or replace function private.hwc_member_leaderboard(p_category text)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_category text := lower(btrim(coalesce(p_category, '')));
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if v_category not in ('stake', 'referral', 'hewad') then
    raise exception 'Invalid leaderboard category.' using errcode = '22023';
  end if;

  with eligible_profiles as (
    select p.id as user_id,
      coalesce(nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'HEWAD Member') as display_name,
      p.created_at
    from public.profiles p
    where lower(coalesce(p.account_status, '')) not in ('suspended', 'banned')
  ),
  position_metrics as (
    select sp.user_id,
      count(*) filter (where sp.deleted_at is null)::integer as total_positions,
      count(*) filter (
        where sp.status = 'active' and sp.deleted_at is null
          and not coalesce(sp.admin_blocked, false)
          and not coalesce(sp.admin_restricted, false)
          and sp.matures_at::date >= current_date
      )::integer as active_positions,
      coalesce(sum(sp.principal) filter (
        where sp.status = 'active' and sp.deleted_at is null
          and not coalesce(sp.admin_blocked, false)
          and not coalesce(sp.admin_restricted, false)
          and sp.matures_at::date >= current_date
      ), 0)::numeric as staked_coins,
      min(sp.matures_at) filter (
        where sp.status = 'active' and sp.deleted_at is null
          and not coalesce(sp.admin_blocked, false)
          and not coalesce(sp.admin_restricted, false)
          and sp.matures_at::date >= current_date
      ) as upcoming_date
    from public.staking_positions sp
    where sp.asset = 'HDC'
    group by sp.user_id
  ),
  referral_metrics as (
    select p.user_id,
      count(child.id) filter (where lower(coalesce(child.account_status, '')) not in ('suspended', 'banned'))::integer as invited_members,
      count(child.id) filter (
        where lower(coalesce(child.account_status, '')) = 'active'
          and exists (
            select 1 from public.staking_positions active_sp
            where active_sp.user_id = child.id and active_sp.asset = 'HDC'
              and active_sp.status = 'active' and active_sp.deleted_at is null
              and not coalesce(active_sp.admin_blocked, false)
              and not coalesce(active_sp.admin_restricted, false)
              and active_sp.matures_at::date >= current_date
          )
      )::integer as active_members,
      count(child.id) filter (
        where lower(coalesce(child.account_status, '')) not in ('suspended', 'banned')
          and lower(coalesce(child.kyc_status, '')) in ('approved', 'verified')
      )::integer as verified_members,
      count(child.id) filter (
        where lower(coalesce(child.account_status, '')) in ('active', 'approved', 'verified')
      )::integer as score_active_referrals
    from eligible_profiles p
    left join public.profiles child on child.referred_by = p.user_id and child.id <> p.user_id
    group by p.user_id
  ),
  commission_paid as (
    select cp.leader_id as user_id, coalesce(sum(cp.amount), 0)::numeric as received_commission
    from public.referral_commission_payments cp group by cp.leader_id
  ),
  commission_pending as (
    select s.leader_id as user_id,
      coalesce(sum(greatest(s.commission_amount - s.paid_amount, 0)), 0)::numeric as remaining_commission
    from public.referral_commission_schedules s
    where s.status = 'active'
    group by s.leader_id
  ),
  legacy_commission as (
    select c.user_id, coalesce(sum(c.amount), 0)::numeric as legacy_commission
    from (
      select x.referrer_id as user_id, x.commission_amount as amount
      from public.simple_referral_commissions x
      union all
      select x.ambassador_id as user_id, x.commission_amount as amount
      from public.ambassador_commissions x
    ) c
    group by c.user_id
  ),
  members as (
    select p.user_id, p.display_name, p.created_at,
      coalesce(sm.staked_coins, 0)::numeric as staked_coins,
      coalesce(sm.total_positions, 0)::integer as total_positions,
      coalesce(sm.active_positions, 0)::integer as active_positions,
      sm.upcoming_date,
      coalesce(rm.invited_members, 0)::integer as invited_members,
      coalesce(rm.active_members, 0)::integer as active_members,
      coalesce(rm.verified_members, 0)::integer as verified_members,
      coalesce(rm.score_active_referrals, 0)::integer as score_active_referrals,
      coalesce(w.staked_hwc, 0)::numeric as hewad_staked,
      coalesce(cp.received_commission, 0)::numeric as received_commission,
      coalesce(cn.remaining_commission, 0)::numeric as remaining_commission,
      (coalesce(cp.received_commission, 0) + coalesce(cn.remaining_commission, 0))::numeric as total_commission,
      coalesce(lc.legacy_commission, 0)::numeric as legacy_commission
    from eligible_profiles p
    left join public.wallets w on w.user_id = p.user_id
    left join position_metrics sm on sm.user_id = p.user_id
    left join referral_metrics rm on rm.user_id = p.user_id
    left join commission_paid cp on cp.user_id = p.user_id
    left join commission_pending cn on cn.user_id = p.user_id
    left join legacy_commission lc on lc.user_id = p.user_id
  ),
  maxima as (
    select coalesce(max(hewad_staked), 0)::numeric as max_staked,
      coalesce(max(score_active_referrals), 0)::numeric as max_active_referrals,
      coalesce(max(legacy_commission), 0)::numeric as max_commission
    from members
  ),
  scored as (
    select m.*,
      round((
        case when x.max_staked > 0 then (m.hewad_staked / x.max_staked) * 40 else 0 end
        + case when x.max_active_referrals > 0 then (m.score_active_referrals::numeric / x.max_active_referrals) * 35 else 0 end
        + case when x.max_commission > 0 then (m.legacy_commission / x.max_commission) * 25 else 0 end
      ), 8)::numeric as hewad_score
    from members m cross join maxima x
  ),
  eligible_members as (
    select * from scored s
    where case
      when v_category = 'stake' then s.staked_coins > 0
      when v_category = 'referral' then s.invited_members > 0
      else true
    end
  ),
  ranked as (
    select row_number() over (
      order by
        case when v_category = 'stake' then staked_coins end desc nulls last,
        case when v_category = 'referral' then invited_members end desc nulls last,
        case when v_category = 'referral' then total_commission end desc nulls last,
        case when v_category = 'referral' then active_members end desc nulls last,
        case when v_category = 'hewad' then hewad_score end desc nulls last,
        case when v_category = 'hewad' then hewad_staked end desc nulls last,
        case when v_category = 'hewad' then score_active_referrals end desc nulls last,
        case when v_category = 'hewad' then legacy_commission end desc nulls last,
        created_at asc, user_id asc
    ) as rank_no, e.*
    from eligible_members e
  ),
  shaped as (
    select r.rank_no,
      jsonb_build_object(
        'rank', r.rank_no, 'name', r.display_name,
        'staked_coins', r.staked_coins,
        'hewad_staked', r.hewad_staked,
        'score_active_referrals', r.score_active_referrals,
        'hewad_commission', r.legacy_commission,
        'total_positions', r.total_positions,
        'active_positions', r.active_positions,
        'upcoming_date', r.upcoming_date,
        'invited_members', r.invited_members,
        'active_members', r.active_members,
        'verified_members', r.verified_members,
        'total_commission', r.total_commission,
        'received_commission', r.received_commission,
        'remaining_commission', r.remaining_commission,
        'hewad_score', r.hewad_score
      ) as member_json
    from ranked r
  )
  select jsonb_build_object(
    'category', v_category,
    'total_members', (select count(*) from ranked),
    'top_members', coalesce((
      select jsonb_agg(s.member_json order by s.rank_no)
      from shaped s where s.rank_no <= 500
    ), '[]'::jsonb),
    'my_rank', (
      select s.member_json
      from shaped s join ranked r on r.rank_no = s.rank_no
      where r.user_id = v_uid
    )
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function private.hwc_member_leaderboard(text) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.hwc_member_leaderboard(text) to authenticated;

create or replace function public.hwc_member_leaderboard(p_category text)
returns jsonb
language sql
stable
security invoker
set search_path to ''
as $function$
  select private.hwc_member_leaderboard(p_category);
$function$;

revoke all on function public.hwc_member_leaderboard(text) from public, anon;
grant execute on function public.hwc_member_leaderboard(text) to authenticated;

comment on function public.hwc_member_leaderboard(text) is
'Authenticated read-only member leaderboard. Returns top 500 and caller rank for stake, referral, or weighted Hewad categories; excludes private contact and account identifiers.';
