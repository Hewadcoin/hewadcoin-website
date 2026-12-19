
create or replace function private.hwc_admin_create_staking_profit_batch(p_percent numeric)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_admin uuid := (select auth.uid());
  v_rate numeric(30,12);
  v_batch uuid;
  v_count integer := 0;
  v_total_usd numeric(30,8) := 0;
  v_total_hdc numeric(30,8) := 0;
begin
  if v_admin is null or not (
    public.admin_mgmt_has_permission('staking_management')
    or public.admin_mgmt_has_permission('position_management')
  ) then
    raise exception 'Staking Management permission required.' using errcode='42501';
  end if;
  if p_percent is null or p_percent<=0 or p_percent>100 then
    raise exception 'Profit percentage must be greater than 0 and no more than 100.';
  end if;

  select er.rate into v_rate
  from public.exchange_rates er
  where er.base_asset='USD' and er.quote_asset='HDC' and er.active=true
  order by er.updated_at desc limit 1;
  if coalesce(v_rate,0)<=0 then
    select 1/er.rate into v_rate
    from public.exchange_rates er
    where er.base_asset='HDC' and er.quote_asset='USD' and er.active=true and er.rate>0
    order by er.updated_at desc limit 1;
  end if;
  if coalesce(v_rate,0)<=0 then
    raise exception 'The current USD to HDC exchange rate is unavailable.';
  end if;

  insert into public.staking_profit_batches(
    percent,status,created_by,due_at,exchange_rate_usd_to_hdc
  ) values (
    round(p_percent,6),'pending',v_admin,clock_timestamp()+interval '60 seconds',v_rate
  ) returning id into v_batch;

  insert into public.staking_profit_payouts(
    batch_id,position_id,user_id,principal_usd,profit_usd,hdc_amount
  )
  select
    v_batch,sp.id,sp.user_id,
    round(coalesce(sp.usd_value_at_stake,
      sp.original_principal*coalesce(sp.usd_rate_at_stake,1/v_rate)),8),
    round(coalesce(sp.usd_value_at_stake,
      sp.original_principal*coalesce(sp.usd_rate_at_stake,1/v_rate))*p_percent/100,8),
    round((coalesce(sp.usd_value_at_stake,
      sp.original_principal*coalesce(sp.usd_rate_at_stake,1/v_rate))*p_percent/100)*v_rate,8)
  from public.staking_positions sp
  where sp.asset='HDC'
    and sp.duration_days=360
    and sp.status='active'
    and sp.started_at<clock_timestamp()
    and sp.matures_at>clock_timestamp()
    and sp.deleted_at is null
    and not sp.admin_blocked
    and not sp.admin_restricted
    and coalesce(sp.usd_value_at_stake,
      sp.original_principal*coalesce(sp.usd_rate_at_stake,1/v_rate))>0;

  get diagnostics v_count = row_count;
  if v_count=0 then
    delete from public.staking_profit_batches where id=v_batch;
    raise exception 'No eligible active HDC staking positions were found.';
  end if;

  select coalesce(sum(profit_usd),0),coalesce(sum(hdc_amount),0)
    into v_total_usd,v_total_hdc
  from public.staking_profit_payouts where batch_id=v_batch;

  update public.staking_profit_batches
     set positions_processed=v_count,total_usd=v_total_usd,total_hdc=v_total_hdc
   where id=v_batch;

  insert into public.admin_audit_logs(actor_user_id,action,details)
  values(v_admin,'staking_profit_batch_created',jsonb_build_object(
    'batch_id',v_batch,'percent',p_percent,'positions',v_count,
    'total_usd',v_total_usd,'total_hdc',v_total_hdc,
    'rate_usd_to_hdc',v_rate,'auto_approve_after_seconds',60
  ));

  return jsonb_build_object(
    'batch_id',v_batch,'percent',round(p_percent,6),'positions_processed',v_count,
    'total_usd',v_total_usd,'total_hdc',v_total_hdc,
    'exchange_rate_usd_to_hdc',v_rate,
    'created_at',clock_timestamp(),'due_at',clock_timestamp()+interval '60 seconds',
    'status','pending'
  );
end;
$function$;

create or replace function private.hwc_process_pending_staking_profit_batches()
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  b record;
  p record;
  v_tx uuid;
  v_processed integer:=0;
begin
  for b in
    select id from public.staking_profit_batches
    where status='pending' and due_at<=clock_timestamp()
    order by due_at
    for update skip locked
  loop
    for p in
      select id,user_id,hdc_amount,profit_usd,position_id
      from public.staking_profit_payouts
      where batch_id=b.id and status='pending'
      order by user_id,position_id
      for update
    loop
      if not exists (
        select 1 from public.staking_positions sp
        where sp.id=p.position_id
          and sp.status='active'
          and sp.matures_at>clock_timestamp()
          and sp.deleted_at is null
          and not sp.admin_blocked
          and not sp.admin_restricted
      ) then
        update public.staking_profit_payouts set status='cancelled'
        where id=p.id and status='pending';
        continue;
      end if;

      insert into public.wallets(user_id) values(p.user_id)
      on conflict(user_id) do nothing;
      update public.wallets
         set balance_hwc=balance_hwc+p.hdc_amount,updated_at=clock_timestamp()
       where user_id=p.user_id;

      insert into public.wallet_transactions(
        user_id,asset,amount,transaction_type,status,description,reference,created_by
      ) values(
        p.user_id,'HDC',p.hdc_amount,'credit','completed',
        'Admin staking profit · USD value $'||p.profit_usd::text,
        p.id::text,null
      ) returning id into v_tx;

      update public.staking_profit_payouts
         set status='paid',wallet_transaction_id=v_tx,paid_at=clock_timestamp()
       where id=p.id;

      insert into public.notifications(user_id,title,body,notification_type)
      values(
        p.user_id,'Staking profit credited',
        '$'||p.profit_usd::text||' USD equivalent profit was credited as '||p.hdc_amount::text||' HDC.',
        'staking_profit'
      );
      v_processed:=v_processed+1;
    end loop;

    update public.staking_profit_batches
       set status=case when exists(
             select 1 from public.staking_profit_payouts where batch_id=b.id and status='paid'
           ) then 'paid' else 'cancelled' end,
           processed_at=clock_timestamp(),
           positions_processed=(select count(*) from public.staking_profit_payouts where batch_id=b.id and status='paid'),
           total_usd=coalesce((select sum(profit_usd) from public.staking_profit_payouts where batch_id=b.id and status='paid'),0),
           total_hdc=coalesce((select sum(hdc_amount) from public.staking_profit_payouts where batch_id=b.id and status='paid'),0)
     where id=b.id;
  end loop;
  return v_processed;
end;
$function$;
