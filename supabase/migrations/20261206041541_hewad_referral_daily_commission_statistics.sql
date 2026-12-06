CREATE OR REPLACE FUNCTION public.hwc_admin_referral_stats(p_period text DEFAULT 'all'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_start date; v_paid numeric(30,8); v_pending numeric(30,8); v_leaders integer; v_members integer; v_active integer; v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  v_start:=case lower(coalesce(p_period,'all'))
    when 'day' then current_date when 'week' then current_date-6
    when 'month' then date_trunc('month',current_date)::date
    when 'year' then date_trunc('year',current_date)::date else null end;
  select coalesce(sum(amount),0) into v_paid from public.referral_commission_payments
    where v_start is null or payment_date>=v_start;
  select coalesce(sum(commission_amount-paid_amount),0) into v_pending from public.referral_commission_schedules
    where status='active' and (v_start is null or created_at::date>=v_start);
  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer level_no,array[p.id]::uuid[] path
      from public.profiles p where p.referred_by is not null
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t join public.profiles parent on parent.id=t.leader_id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and parent.referred_by is not null and not(parent.id=any(t.path))
  )
  select count(distinct t.leader_id),count(distinct t.member_id),
    count(distinct t.member_id) filter(where p.account_status='active' and exists(
      select 1 from public.staking_positions sp where sp.user_id=p.id and sp.asset='HDC'
       and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted
       and sp.matures_at::date>=current_date
    ))
    into v_leaders,v_members,v_active
    from tree t join public.profiles p on p.id=t.member_id;
  select jsonb_build_object('period',coalesce(p_period,'all'),'total_leaders',v_leaders,
    'referral_members',v_members,'active_referrals',v_active,'paid_commission',v_paid,
    'pending_commission',v_pending,'scheduled_commission',(select coalesce(sum(commission_amount),0) from public.referral_commission_schedules
      where v_start is null or created_at::date>=v_start),
    'daily_commission',(select coalesce(sum(amount),0) from public.referral_commission_payments where payment_date=current_date),
    'daily_payments',(select count(*) from public.referral_commission_payments where payment_date=current_date),
    'year_payments',(select coalesce(sum(amount),0) from public.referral_commission_payments where payment_date>=date_trunc('year',current_date)::date)
  ) into v_result;
  return v_result;
end;
$function$
;
