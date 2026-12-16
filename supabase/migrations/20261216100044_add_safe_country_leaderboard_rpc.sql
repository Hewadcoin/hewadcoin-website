create or replace function public.hwc_country_leaderboard()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  with country_counts as (
    select
      coalesce(nullif(btrim(p.country), ''), 'Unassigned') as country,
      count(*)::integer as total_members,
      count(*) filter (where lower(coalesce(p.account_status, '')) = 'active')::integer as active_members
    from public.profiles p
    where lower(coalesce(p.account_status, '')) not in ('suspended', 'banned')
    group by 1
  ),
  ranked as (
    select
      row_number() over (order by total_members desc, active_members desc, country asc) as rank,
      country,
      total_members,
      active_members
    from country_counts
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'rank', rank,
        'country', country,
        'total_members', total_members,
        'active_members', active_members
      ) order by rank
    ),
    '[]'::jsonb
  )
  into v_result
  from ranked;

  return v_result;
end;
$function$;

revoke all on function public.hwc_country_leaderboard() from public, anon;
grant execute on function public.hwc_country_leaderboard() to authenticated;
