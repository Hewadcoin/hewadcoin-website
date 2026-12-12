-- Member-facing Referral Center read model.
-- Read-only: does not change referral rates, commission schedules, or wallet balances.
create or replace function private.hwc_referral_dashboard_internal()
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

  with recursive tree as (
    select p.id as member_id, 1::integer as level_no,
           array[v_uid,p.id]::uuid[] as path
      from public.profiles p
     where p.referred_by = v_uid
    union all
    select child.id, t.level_no + 1, t.path || child.id
      from tree t
      join public.profiles child on child.referred_by = t.member_id
     where t.level_no < 6
       and not (child.id = any(t.path))
  ),
  member_rows as (
    select
      p.id as user_id,
      trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,'')) as full_name,
      p.referral_code,
      p.account_status,
      p.created_at as joined_date,
      t.level_no,
      coalesce((
        select sum(sp.principal)
          from public.staking_positions sp
         where sp.user_id = p.id and sp.asset = 'HDC'
           and sp.status = 'active' and sp.deleted_at is null
           and not sp.admin_blocked and not sp.admin_restricted
           and sp.matures_at::date >= current_date
      ),0) as active_staked_hdc,
      (
        p.account_status = 'active'
        and exists (
          select 1 from public.staking_positions sp
           where sp.user_id = p.id and sp.asset = 'HDC'
             and sp.status = 'active' and sp.deleted_at is null
             and not sp.admin_blocked and not sp.admin_restricted
             and sp.matures_at::date >= current_date
        )
      ) as is_active,
      coalesce((
        select sum(cp.amount)
          from public.referral_commission_payments cp
         where cp.leader_id = v_uid and cp.staker_id = p.id
      ),0) as commission_total
    from tree t
    join public.profiles p on p.id = t.member_id
  ),
  level_rows as (
    select
      l.level_no,
      l.commission_percent,
      l.enabled,
      coalesce((
        select sum(cp.amount) from public.referral_commission_payments cp
         where cp.leader_id = v_uid and cp.level_no = l.level_no
      ),0) as earned,
      coalesce((
        select sum(greatest(s.commission_amount-s.paid_amount,0))
          from public.referral_commission_schedules s
         where s.leader_id = v_uid and s.level_no = l.level_no
           and s.status = 'active'
      ),0) as pending
    from public.referral_levels l
  ),
  recent_rows as (
    select
      cp.id,
      cp.level_no as level,
      cp.payment_date,
      cp.created_at,
      cp.amount,
      coalesce(nullif(trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,'')),''),'Member') as member_name,
      s.stake_amount,
      s.commission_percent
    from public.referral_commission_payments cp
    join public.referral_commission_schedules s on s.id = cp.schedule_id
    join public.profiles p on p.id = cp.staker_id
    where cp.leader_id = v_uid
    order by cp.created_at desc
    limit 30
  )
  select jsonb_build_object(
    'referral_code',(select p.referral_code from public.profiles p where p.id=v_uid),
    'total_members',(select count(*) from member_rows),
    'active_members',(select count(*) from member_rows where is_active),
    'inactive_members',(select count(*) from member_rows where not is_active),
    'commission_total',(select coalesce(sum(amount),0) from public.referral_commission_payments where leader_id=v_uid),
    'pending_commission',(select coalesce(sum(greatest(commission_amount-paid_amount,0)),0)
       from public.referral_commission_schedules where leader_id=v_uid and status='active'),
    'commission_levels',(select coalesce(jsonb_agg(jsonb_build_object(
       'level',level_no,'percent',commission_percent,'enabled',enabled,
       'earned',earned,'pending',pending) order by level_no),'[]'::jsonb) from level_rows),
    'members',(select coalesce(jsonb_agg(jsonb_build_object(
       'user_id',user_id,'full_name',full_name,'referral_code',referral_code,
       'account_status',account_status,'joined_date',joined_date,'level',level_no,
       'active_staked_hdc',active_staked_hdc,'is_active',is_active,
       'commission_total',commission_total) order by level_no,joined_date desc),'[]'::jsonb) from member_rows),
    'recent_commissions',(select coalesce(jsonb_agg(jsonb_build_object(
       'id',id,'level',level,'payment_date',payment_date,'created_at',created_at,
       'amount',amount,'member_name',member_name,'stake_amount',stake_amount,
       'commission_percent',commission_percent) order by created_at desc),'[]'::jsonb) from recent_rows)
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function private.hwc_referral_dashboard_internal() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.hwc_referral_dashboard_internal() to authenticated;

create or replace function public.hwc_referral_dashboard()
returns jsonb
language sql
stable
security invoker
set search_path to ''
as $function$
  select private.hwc_referral_dashboard_internal();
$function$;

revoke all on function public.hwc_referral_dashboard() from public, anon;
grant execute on function public.hwc_referral_dashboard() to authenticated;
