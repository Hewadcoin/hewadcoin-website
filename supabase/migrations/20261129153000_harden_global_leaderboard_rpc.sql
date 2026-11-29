-- HEWAD COIN: authenticated, privacy-limited global leaderboard.
-- Ranking: 40% current HDC stake, 35% active direct referrals, 25% earned referral commissions.
-- Position count and registration date are display/tie-break fields, not scoring inputs.

create or replace function private.hwc_global_leaderboard()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_payload jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  with referral_stats as (
    select
      p.id as user_id,
      count(r.id)::integer as referral_count,
      count(r.id) filter (
        where lower(coalesce(r.account_status, '')) in ('active', 'approved', 'verified')
      )::integer as active_referral_count
    from public.profiles p
    left join public.profiles r on r.referred_by = p.id and r.id <> p.id
    group by p.id
  ),
  commission_rows as (
    select c.referrer_id as user_id, c.commission_amount
    from public.simple_referral_commissions c
    union all
    select c.ambassador_id as user_id, c.commission_amount
    from public.ambassador_commissions c
  ),
  commission_stats as (
    select user_id, coalesce(sum(commission_amount), 0)::numeric as referral_earnings
    from commission_rows
    group by user_id
  ),
  position_stats as (
    select
      s.user_id,
      count(*) filter (
        where coalesce(s.status, '') not in ('reset', 'deleted', 'cancelled')
      )::integer as position_count
    from public.staking_positions s
    where s.asset = 'HDC'
    group by s.user_id
  ),
  members as (
    select
      p.id as user_id,
      coalesce(nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'HEWAD Member') as display_name,
      coalesce(w.staked_hwc, 0)::numeric as total_staked,
      coalesce(ps.position_count, 0)::integer as positions,
      coalesce(rs.referral_count, 0)::integer as referrals,
      coalesce(rs.active_referral_count, 0)::integer as active_referrals,
      coalesce(cs.referral_earnings, 0)::numeric as referral_earnings,
      p.created_at as registered_at
    from public.profiles p
    left join public.wallets w on w.user_id = p.id
    left join referral_stats rs on rs.user_id = p.id
    left join commission_stats cs on cs.user_id = p.id
    left join position_stats ps on ps.user_id = p.id
    where lower(coalesce(p.account_status, '')) not in ('suspended', 'banned')
  ),
  maxima as (
    select
      coalesce(max(total_staked), 0)::numeric as max_staked,
      coalesce(max(active_referrals), 0)::numeric as max_active_referrals,
      coalesce(max(referral_earnings), 0)::numeric as max_referral_earnings
    from members
  ),
  scored as (
    select
      m.*,
      round((
        case when x.max_staked > 0 then (m.total_staked / x.max_staked) * 40 else 0 end
        + case when x.max_active_referrals > 0 then (m.active_referrals::numeric / x.max_active_referrals) * 35 else 0 end
        + case when x.max_referral_earnings > 0 then (m.referral_earnings / x.max_referral_earnings) * 25 else 0 end
      ), 8)::numeric as league_score
    from members m
    cross join maxima x
  ),
  ranked as (
    select
      row_number() over (
        order by
          league_score desc,
          total_staked desc,
          active_referrals desc,
          referral_earnings desc,
          registered_at asc,
          user_id asc
      ) as rank,
      s.*
    from scored s
  )
  select jsonb_build_object(
    'total_members', (select count(*) from ranked),
    'top_members', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'rank', r.rank,
          'user_id', r.user_id,
          'name', r.display_name,
          'total_staked', r.total_staked,
          'positions', r.positions,
          'referrals', r.referrals,
          'active_referrals', r.active_referrals,
          'registration_date', r.registered_at,
          'referral_earnings', r.referral_earnings,
          'score', r.league_score
        ) order by r.rank
      )
      from ranked r
      where r.rank <= 200
    ), '[]'::jsonb),
    'my_rank', (
      select jsonb_build_object(
        'rank', r.rank,
        'user_id', r.user_id,
        'name', r.display_name,
        'total_staked', r.total_staked,
        'positions', r.positions,
        'referrals', r.referrals,
        'active_referrals', r.active_referrals,
        'registration_date', r.registered_at,
        'referral_earnings', r.referral_earnings,
        'score', r.league_score
      )
      from ranked r
      where r.user_id = v_uid
    )
  )
  into v_payload;

  return v_payload;
end;
$function$;

revoke all on function public.hwc_global_leaderboard() from public, anon;
grant execute on function public.hwc_global_leaderboard() to authenticated;


-- Public API wrapper remains invoker-only. The implementation is in the
-- non-exposed private schema and independently validates auth.uid().
create or replace function public.hwc_global_leaderboard()
returns jsonb
language sql
stable
security invoker
set search_path to ''
as $function$
  select private.hwc_global_leaderboard();
$function$;

grant usage on schema private to authenticated;
revoke all on function private.hwc_global_leaderboard() from public, anon;
grant execute on function private.hwc_global_leaderboard() to authenticated;
revoke all on function public.hwc_global_leaderboard() from public, anon;
grant execute on function public.hwc_global_leaderboard() to authenticated;
