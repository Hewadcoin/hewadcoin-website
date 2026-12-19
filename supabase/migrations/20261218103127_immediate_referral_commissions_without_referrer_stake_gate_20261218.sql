
create or replace function private.hwc_process_referral_commissions(
  p_run_date date default current_date,
  p_position_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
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
      update public.referral_commission_schedules
         set status='stopped',updated_at=now() where id=v_schedule.id;
      continue;
    end if;
    if v_position.deleted_at is not null
       or v_position.admin_blocked
       or v_position.admin_restricted
       or v_position.matures_at::date<p_run_date
       or v_position.status in ('blocked','completed','reset','cancelled','burned') then
      update public.referral_commission_schedules
         set status='stopped',updated_at=now() where id=v_schedule.id;
      continue;
    end if;
    if v_position.status is distinct from 'active' then
      continue;
    end if;

    if exists(
      select 1 from public.referral_leader_controls c
      where c.user_id=v_schedule.leader_id and c.earnings_blocked
    ) then
      continue;
    end if;

    if not exists(
      select 1 from public.referral_levels l
      where l.level_no=v_schedule.level_no and l.enabled
    ) then
      continue;
    end if;

    if v_schedule.distribution_enabled then
      if exists(
        select 1 from public.referral_commission_payments p
        where p.schedule_id=v_schedule.id and p.payment_date=p_run_date
      ) then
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
         set status='completed',updated_at=now() where id=v_schedule.id;
      continue;
    end if;

    insert into public.wallets(user_id)
    values(v_schedule.leader_id) on conflict(user_id) do nothing;
    perform 1 from public.wallets w
    where w.user_id=v_schedule.leader_id for update;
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
      schedule_id,leader_id,staker_id,staking_position_id,level_no,
      payment_date,amount,wallet_transaction_id
    ) values (
      v_schedule.id,v_schedule.leader_id,v_schedule.staker_id,
      v_schedule.staking_position_id,v_schedule.level_no,
      p_run_date,v_amount,v_tx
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

  return jsonb_build_object(
    'processed',v_processed,'total_paid',round(v_total,8),'payment_date',p_run_date
  );
end;
$function$;
