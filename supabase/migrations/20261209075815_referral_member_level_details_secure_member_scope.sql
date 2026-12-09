-- Member-scoped referral level detail and profile read model.
-- The caller can only read members in their own six-level referral tree.
-- Financial commission calculations and existing schedules are not modified.
create or replace function public.hwc_referral_member_level_details(p_level integer)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;
  if p_level is null or p_level < 1 or p_level > 6 then
    raise exception 'Invalid referral level.';
  end if;

  with recursive tree as (
    select p.id as member_id, 1::integer as level_no, array[p.id]::uuid[] as path
      from public.profiles p
     where p.referred_by = v_uid
    union all
    select child.id, t.level_no + 1, t.path || child.id
      from tree t
      join public.profiles child on child.referred_by = t.member_id
     where t.level_no < p_level
       and not (child.id = any(t.path))
  ),
  level_members as (
    select distinct t.member_id
      from tree t
     where t.level_no = p_level
  ),
  member_rows as (
    select
      p.id as user_id,
      p.first_name,
      p.last_name,
      trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) as full_name,
      p.referral_code,
      p.kyc_status,
      p.account_status,
      p.avatar_url,
      p.created_at as joined_date,
      case when p.referred_by is not null then p.created_at else null end as invited_date,
      coalesce((
        select sum(sp.principal)
          from public.staking_positions sp
         where sp.user_id = p.id
           and sp.asset = 'HDC'
           and sp.status = 'active'
           and sp.deleted_at is null
           and not sp.admin_blocked
           and not sp.admin_restricted
           and sp.matures_at::date >= current_date
      ), 0) as total_staked_hdc,
      (
        select count(*)
          from public.staking_positions sp
         where sp.user_id = p.id
           and sp.asset = 'HDC'
           and sp.status = 'active'
           and sp.deleted_at is null
           and not sp.admin_blocked
           and not sp.admin_restricted
           and sp.matures_at::date >= current_date
      ) as active_positions,
      (
        select count(*)
          from public.staking_positions sp
         where sp.user_id = p.id
           and sp.asset = 'HDC'
           and sp.status = 'active'
           and sp.deleted_at is null
           and not sp.admin_blocked
           and not sp.admin_restricted
           and sp.matures_at::date >= current_date
      ) as total_positions,
      (
        select count(*)
          from public.profiles child
         where child.referred_by = p.id
      ) as invited_members,
      (
        select count(*)
          from public.profiles child
         where child.referred_by = p.id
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
                and sp.matures_at::date >= current_date
           )
      ) as active_invited_members,
      (
        p.account_status = 'active'
        and exists (
          select 1
            from public.staking_positions sp
           where sp.user_id = p.id
             and sp.asset = 'HDC'
             and sp.status = 'active'
             and sp.deleted_at is null
             and not sp.admin_blocked
             and not sp.admin_restricted
             and sp.matures_at::date >= current_date
        )
      ) as is_active
    from level_members lm
    join public.profiles p on p.id = lm.member_id
  )
  select jsonb_build_object(
    'level', p_level,
    'total_accounts', (select count(*) from member_rows),
    'active_accounts', (select count(*) from member_rows where is_active),
    'received_commission', (
      select coalesce(sum(cp.amount), 0)
        from public.referral_commission_payments cp
       where cp.leader_id = v_uid
         and cp.level_no = p_level
    ),
    'pending_commission', (
      select coalesce(sum(greatest(s.commission_amount - s.paid_amount, 0)), 0)
        from public.referral_commission_schedules s
       where s.leader_id = v_uid
         and s.level_no = p_level
         and s.status = 'active'
    ),
    'members', (
      select coalesce(
        jsonb_agg(to_jsonb(m) order by m.joined_date desc),
        '[]'::jsonb
      )
      from member_rows m
    )
  )
  into v_result;

  return v_result;
end;
$function$;

revoke all on function public.hwc_referral_member_level_details(integer) from public, anon;
grant execute on function public.hwc_referral_member_level_details(integer) to authenticated;
