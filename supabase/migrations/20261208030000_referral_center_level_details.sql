-- Referral Center level detail read model. Keeps payout calculations unchanged.
-- Level 6 is configured at the already-approved 10% rate.
insert into public.referral_levels(level_no,commission_percent,enabled)
values (6,10,true)
on conflict(level_no) do nothing;

create or replace function public.hwc_admin_referral_level_details(p_level smallint)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.';
  end if;
  if p_level is null or p_level < 1 or p_level > 6 then
    raise exception 'Invalid referral level.';
  end if;

  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer as level_no,
           array[p.id]::uuid[] as path
      from public.profiles p
     where p.referred_by is not null
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t
      join public.profiles parent on parent.id=t.leader_id
     where t.level_no<6 and parent.referred_by is not null
       and not(parent.id=any(t.path))
  ),
  level_members as (
    select distinct t.member_id
      from tree t where t.level_no=p_level
  ),
  members as (
    select p.id as user_id,
      trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) as full_name,
      u.email,p.referral_code,p.kyc_status,p.account_status,p.created_at,
      exists(select 1 from public.staking_positions sp
        where sp.user_id=p.id and sp.asset='HDC' and sp.status='active'
          and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted
          and sp.matures_at::date>=current_date) as is_active
    from level_members lm
    join public.profiles p on p.id=lm.member_id
    join auth.users u on u.id=p.id
  )
  select jsonb_build_object(
    'level',p_level,
    'total_accounts',(select count(*) from members),
    'active_accounts',(select count(*) from members where is_active),
    'received_profit',(select coalesce(sum(amount),0)
      from public.referral_commission_payments where level_no=p_level),
    'pending_profit',(select coalesce(sum(greatest(commission_amount-paid_amount,0)),0)
      from public.referral_commission_schedules where level_no=p_level and status='active'),
    'members',(select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at desc),'[]'::jsonb) from members m)
  ) into v_result;
  return v_result;
end;
$function$;

revoke all on function public.hwc_admin_referral_level_details(smallint) from public,anon;
grant execute on function public.hwc_admin_referral_level_details(smallint) to authenticated;
