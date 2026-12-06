CREATE OR REPLACE FUNCTION private.hwc_process_referral_commissions(p_run_date date DEFAULT CURRENT_DATE, p_position_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_settings public.referral_settings%rowtype;
  v_schedule public.referral_commission_schedules%rowtype;
  v_position record;
  v_amount numeric(30,8);
  v_tx uuid;
  v_processed integer:=0;
  v_total numeric(30,8):=0;
begin
  perform pg_catalog.pg_advisory_xact_lock(77192026,5);
  select * into v_settings from public.referral_settings where id=1;
  if not found or not v_settings.system_enabled then
    return jsonb_build_object('processed',0,'total_paid',0,'reason','referral system disabled');
  end if;

  update public.referral_commission_schedules
     set status='expired',updated_at=now()
   where status='active' and ends_on<p_run_date;

  for v_schedule in
    select s.*
      from public.referral_commission_schedules s
     where s.status='active'
       and (p_position_id is null or s.staking_position_id=p_position_id)
       and (
         (s.distribution_enabled and p_run_date between s.started_on and s.ends_on)
         or (not s.distribution_enabled and s.paid_amount<s.commission_amount)
       )
     order by s.created_at,s.level_no
     for update of s skip locked
  loop
    select sp.status,sp.deleted_at,sp.admin_blocked,sp.admin_restricted,sp.matures_at
      into v_position
      from public.staking_positions sp
     where sp.id=v_schedule.staking_position_id;

    if not found then
      update public.referral_commission_schedules set status='stopped',updated_at=now() where id=v_schedule.id;
      continue;
    end if;
    if v_position.deleted_at is not null
       or v_position.admin_blocked
       or v_position.admin_restricted
       or v_position.matures_at::date<p_run_date
       or v_position.status in ('blocked','completed','reset','cancelled') then
      update public.referral_commission_schedules set status='stopped',updated_at=now() where id=v_schedule.id;
      continue;
    end if;
    if v_position.status is distinct from 'active' then
      continue;
    end if;

    if exists(select 1 from public.referral_leader_controls c where c.user_id=v_schedule.leader_id and c.earnings_blocked) then
      continue;
    end if;
    if not exists(
      select 1 from public.staking_positions lp
       where lp.user_id=v_schedule.leader_id
         and lp.asset='HDC' and lp.status='active'
         and lp.deleted_at is null and not lp.admin_blocked and not lp.admin_restricted
         and lp.matures_at::date>=p_run_date
    ) then
      continue;
    end if;
    if not exists(select 1 from public.referral_levels l where l.level_no=v_schedule.level_no and l.enabled) then
      continue;
    end if;

    if v_schedule.distribution_enabled then
      if exists(select 1 from public.referral_commission_payments p where p.schedule_id=v_schedule.id and p.payment_date=p_run_date) then
        continue;
      end if;
      if p_run_date=v_schedule.ends_on then
        v_amount:=round(v_schedule.commission_amount-v_schedule.paid_amount,8);
      else
        v_amount:=v_schedule.daily_amount;
      end if;
    else
      v_amount:=round(v_schedule.commission_amount-v_schedule.paid_amount,8);
    end if;

    if v_amount<=0 then
      update public.referral_commission_schedules
         set status='completed',updated_at=now()
       where id=v_schedule.id;
      continue;
    end if;

    insert into public.wallets(user_id) values(v_schedule.leader_id) on conflict(user_id) do nothing;
    perform 1 from public.wallets w where w.user_id=v_schedule.leader_id for update;
    update public.wallets
       set balance_hwc=balance_hwc+v_amount,updated_at=now()
     where user_id=v_schedule.leader_id;

    insert into public.wallet_transactions(
      user_id,asset,amount,transaction_type,status,description,reference,created_by
    ) values (
      v_schedule.leader_id,'HDC',v_amount,'referral_reward','completed',
      'Referral commission · Level '||v_schedule.level_no::text,
      'referral:'||v_schedule.id::text||':'||p_run_date::text,
      v_schedule.staker_id
    ) returning id into v_tx;

    insert into public.referral_commission_payments(
      schedule_id,leader_id,staker_id,staking_position_id,level_no,payment_date,amount,wallet_transaction_id
    ) values (
      v_schedule.id,v_schedule.leader_id,v_schedule.staker_id,v_schedule.staking_position_id,
      v_schedule.level_no,p_run_date,v_amount,v_tx
    );

    update public.referral_commission_schedules
       set paid_amount=round(paid_amount+v_amount,8),
           last_paid_date=p_run_date,
           status=case when paid_amount+v_amount>=commission_amount then 'completed' else status end,
           updated_at=now()
     where id=v_schedule.id;

    v_processed:=v_processed+1;
    v_total:=v_total+v_amount;
  end loop;

  return jsonb_build_object('processed',v_processed,'total_paid',round(v_total,8),'payment_date',p_run_date);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_referral_member_dashboard()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid:=auth.uid();
  v_code text;
  v_members jsonb;
  v_history jsonb;
  v_levels jsonb;
  v_paid numeric(30,8);
  v_pending numeric(30,8);
  v_count integer;
  v_active integer;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select p.referral_code into v_code from public.profiles p where p.id=v_uid;
  with recursive tree as (
    select p.id,p.first_name,p.last_name,p.referral_code,p.account_status,p.created_at,
           1::integer as level_no,array[p.id]::uuid[] as path
      from public.profiles p where p.referred_by=v_uid
    union all
    select c.id,c.first_name,c.last_name,c.referral_code,c.account_status,c.created_at,
           t.level_no+1,t.path||c.id
      from tree t join public.profiles c on c.referred_by=t.id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and not(c.id=any(t.path))
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',x.id,'first_name',x.first_name,'last_name',x.last_name,'referral_code',x.referral_code,
    'account_status',x.account_status,'created_at',x.created_at,'level',x.level_no,
    'active_positions',x.active_positions,'stake_total',x.stake_total,
    'commission_paid',x.commission_paid
  ) order by x.level_no,x.created_at desc),'[]'::jsonb),
  count(*)::integer,
  count(*) filter(where x.account_status='active' and x.active_positions>0)::integer
  into v_members,v_count,v_active
  from (
    select t.*,
      (select count(*) from public.staking_positions sp where sp.user_id=t.id and sp.asset='HDC'
        and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted) as active_positions,
      coalesce((select sum(sp.principal) from public.staking_positions sp where sp.user_id=t.id and sp.asset='HDC'
        and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),0) as stake_total,
      coalesce((select sum(cp.amount) from public.referral_commission_payments cp
        where cp.leader_id=v_uid and cp.staker_id=t.id),0) as commission_paid
    from tree t
  ) x;

  select coalesce(sum(p.amount),0) into v_paid
    from public.referral_commission_payments p where p.leader_id=v_uid;
  select coalesce(sum(s.commission_amount-s.paid_amount),0) into v_pending
    from public.referral_commission_schedules s
   where s.leader_id=v_uid and s.status='active';

  select coalesce(jsonb_agg(jsonb_build_object(
    'level',l.level_no,'percent',l.commission_percent,'enabled',l.enabled,
    'paid',coalesce(pa.paid,0),'pending',coalesce(pe.pending,0)
  ) order by l.level_no),'[]'::jsonb)
  into v_levels
  from public.referral_levels l
  left join (
    select p.level_no,sum(p.amount) paid
      from public.referral_commission_payments p
     where p.leader_id=v_uid group by p.level_no
  ) pa on pa.level_no=l.level_no
  left join (
    select s.level_no,sum(s.commission_amount-s.paid_amount) pending
      from public.referral_commission_schedules s
     where s.leader_id=v_uid and s.status='active' group by s.level_no
  ) pe on pe.level_no=l.level_no;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'staker_id',p.staker_id,'staker_name',trim(coalesce(pr.first_name,'')||' '||coalesce(pr.last_name,'')),
    'level',p.level_no,'amount',p.amount,'payment_date',p.payment_date,
    'position_id',p.staking_position_id
  ) order by p.payment_date desc,p.created_at desc),'[]'::jsonb)
  into v_history
  from (
    select * from public.referral_commission_payments
     where leader_id=v_uid order by payment_date desc,created_at desc limit 50
  ) p left join public.profiles pr on pr.id=p.staker_id;

  return jsonb_build_object(
    'referral_code',v_code,'total_referrals',coalesce(v_count,0),'active_referrals',coalesce(v_active,0),
    'commission_paid',v_paid,'commission_pending',v_pending,
    'members',v_members,'levels',v_levels,'history',v_history
  );
end;
$function$;