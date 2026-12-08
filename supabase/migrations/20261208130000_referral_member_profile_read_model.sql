-- Admin-only, least-privilege profile read model for invited referral members.
-- Returns only the fields approved for the member profile screen.
create or replace function public.hwc_admin_referral_member_profile(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.';
  end if;
  if p_user_id is null then
    raise exception 'Member ID is required.';
  end if;

  select jsonb_build_object(
    'user_id', p.id,
    'full_name', trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,'')),
    'email', u.email,
    'mobile_number', p.mobile_number,
    'kyc_status', p.kyc_status,
    'account_status', p.account_status,
    'referral_code', p.referral_code,
    'joined_date', p.created_at,
    'invited_date', case when p.referred_by is not null then p.created_at else null end,
    'avatar_url', p.avatar_url,
    'total_invited_members', (
      select count(*) from public.profiles child where child.referred_by = p.id
    ),
    'active_invited_members', (
      select count(*)
      from public.profiles child
      where child.referred_by = p.id
        and child.account_status = 'active'
        and exists (
          select 1 from public.staking_positions sp
          where sp.user_id = child.id
            and sp.asset = 'HDC'
            and sp.status = 'active'
            and sp.deleted_at is null
            and not sp.admin_blocked
            and not sp.admin_restricted
            and sp.matures_at::date >= current_date
        )
    ),
    'total_staked_hdc', (
      select coalesce(sum(sp.principal),0)
      from public.staking_positions sp
      where sp.user_id = p.id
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
      where sp.user_id = p.id
        and sp.asset = 'HDC'
        and sp.status = 'active'
        and sp.deleted_at is null
        and not sp.admin_blocked
        and not sp.admin_restricted
        and sp.matures_at::date >= current_date
    )
  )
  into v_result
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = p_user_id;

  if v_result is null then
    raise exception 'Referral member was not found.';
  end if;
  return v_result;
end;
$function$;

revoke all on function public.hwc_admin_referral_member_profile(uuid) from public, anon;
grant execute on function public.hwc_admin_referral_member_profile(uuid) to authenticated;