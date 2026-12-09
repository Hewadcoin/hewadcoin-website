-- Add investment summary metrics for the member's assigned leader.
-- Keeps the existing authenticated-only RPC and returns aggregate values only.
create or replace function private.hwc_member_leader_profile_core()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  v_uid uuid := auth.uid();
  v_leader_id uuid;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode='42501';
  end if;

  select p.referred_by into v_leader_id
  from public.profiles p
  where p.id = v_uid;

  if v_leader_id is null then
    return jsonb_build_object('has_leader', false);
  end if;

  select jsonb_build_object(
    'has_leader', true,
    'user_id', leader.id,
    'first_name', leader.first_name,
    'last_name', leader.last_name,
    'referral_code', leader.referral_code,
    'avatar_url', leader.avatar_url,
    'account_status', leader.account_status,
    'total_invited_members', (
      select count(*)
      from public.profiles child
      where child.referred_by = leader.id
    ),
    'active_members', (
      select count(*)
      from public.profiles child
      where child.referred_by = leader.id
        and child.account_status = 'active'
        and exists (
          select 1
          from public.staking_positions sp
          where sp.user_id = child.id
            and sp.asset = 'HDC'
            and sp.status = 'active'
            and sp.deleted_at is null
            and not sp.admin_blocked
            and not sp.admin_restricted
        )
    ),
    'total_invested_usd', (
      select coalesce(sum(sp.usd_value_at_stake), 0)
      from public.staking_positions sp
      where sp.user_id = leader.id
        and sp.asset = 'HDC'
        and sp.status = 'active'
        and sp.deleted_at is null
        and not sp.admin_blocked
        and not sp.admin_restricted
        and sp.matures_at::date >= current_date
    ),
    'total_staked_hdc', (
      select coalesce(sum(sp.principal), 0)
      from public.staking_positions sp
      where sp.user_id = leader.id
        and sp.asset = 'HDC'
        and sp.status = 'active'
        and sp.deleted_at is null
        and not sp.admin_blocked
        and not sp.admin_restricted
        and sp.matures_at::date >= current_date
    ),
    'total_positions', (
      select count(*)
      from public.staking_positions sp
      where sp.user_id = leader.id
        and sp.asset = 'HDC'
        and sp.status = 'active'
        and sp.deleted_at is null
        and not sp.admin_blocked
        and not sp.admin_restricted
        and sp.matures_at::date >= current_date
    )
  ) into v_result
  from public.profiles leader
  where leader.id = v_leader_id;

  return coalesce(v_result, jsonb_build_object('has_leader', false));
end;
$$;

revoke all on function private.hwc_member_leader_profile_core() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.hwc_member_leader_profile_core() to authenticated;

create or replace function public.hwc_member_leader_profile()
returns jsonb language sql stable security invoker set search_path=''
as $$
  select private.hwc_member_leader_profile_core();
$$;

revoke all on function public.hwc_member_leader_profile() from public, anon;
grant execute on function public.hwc_member_leader_profile() to authenticated;
