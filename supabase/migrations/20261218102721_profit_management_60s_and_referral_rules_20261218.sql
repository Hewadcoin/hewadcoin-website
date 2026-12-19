
create table if not exists public.staking_profit_batches (
  id uuid primary key default gen_random_uuid(),
  percent numeric(12,6) not null check (percent > 0 and percent <= 100),
  status text not null default 'pending' check (status in ('pending','paid','cancelled','failed')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default clock_timestamp(),
  due_at timestamptz not null,
  processed_at timestamptz,
  positions_processed integer not null default 0,
  total_usd numeric(30,8) not null default 0,
  total_hdc numeric(30,8) not null default 0,
  exchange_rate_usd_to_hdc numeric(30,12) not null,
  cancel_note text
);
create index if not exists staking_profit_batches_due_idx
  on public.staking_profit_batches(status,due_at);

create table if not exists public.staking_profit_payouts (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.staking_profit_batches(id),
  position_id uuid not null references public.staking_positions(id),
  user_id uuid not null references auth.users(id),
  principal_usd numeric(30,8) not null,
  profit_usd numeric(30,8) not null,
  hdc_amount numeric(30,8) not null,
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  wallet_transaction_id uuid references public.wallet_transactions(id),
  created_at timestamptz not null default clock_timestamp(),
  paid_at timestamptz,
  unique(batch_id,position_id)
);
create index if not exists staking_profit_payouts_batch_idx
  on public.staking_profit_payouts(batch_id,status);

alter table public.staking_profit_batches enable row level security;
alter table public.staking_profit_payouts enable row level security;
revoke all on public.staking_profit_batches,public.staking_profit_payouts from public,anon,authenticated;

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
  order by er.updated_at desc
  limit 1;

  if coalesce(v_rate,0)<=0 then
    select 1/er.rate into v_rate
    from public.exchange_rates er
    where er.base_asset='HDC' and er.quote_asset='USD' and er.active=true and er.rate>0
    order by er.updated_at desc
    limit 1;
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
    round(coalesce(sp.usd_value_at_stake,sp.original_principal*sp.usd_rate_at_stake),8),
    round(coalesce(sp.usd_value_at_stake,sp.original_principal*sp.usd_rate_at_stake)*p_percent/100,8),
    round((coalesce(sp.usd_value_at_stake,sp.original_principal*sp.usd_rate_at_stake)*p_percent/100)*v_rate,8)
  from public.staking_positions sp
  where sp.asset='HDC'
    and sp.duration_days=360
    and sp.status='active'
    and sp.started_at<clock_timestamp()
    and sp.matures_at>clock_timestamp()
    and sp.deleted_at is null
    and not sp.admin_blocked
    and not sp.admin_restricted
    and coalesce(sp.usd_value_at_stake,sp.original_principal*sp.usd_rate_at_stake)>0;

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

create or replace function private.hwc_admin_cancel_staking_profit_batch(p_batch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_admin uuid := (select auth.uid());
  v_batch public.staking_profit_batches%rowtype;
begin
  if v_admin is null or not (
    public.admin_mgmt_has_permission('staking_management')
    or public.admin_mgmt_has_permission('position_management')
  ) then
    raise exception 'Staking Management permission required.' using errcode='42501';
  end if;

  select * into v_batch from public.staking_profit_batches
  where id=p_batch_id for update;
  if not found then raise exception 'Profit batch not found.'; end if;
  if v_batch.status<>'pending' then raise exception 'This profit batch is no longer pending.'; end if;
  if clock_timestamp()>=v_batch.due_at then
    raise exception 'The 60-second cancellation period has expired. Automatic processing is now due.';
  end if;

  update public.staking_profit_batches
     set status='cancelled',cancel_note='Cancelled by administrator'
   where id=p_batch_id;
  update public.staking_profit_payouts set status='cancelled'
   where batch_id=p_batch_id and status='pending';

  insert into public.admin_audit_logs(actor_user_id,action,details)
  values(v_admin,'staking_profit_batch_cancelled',jsonb_build_object('batch_id',p_batch_id));

  return jsonb_build_object('success',true,'batch_id',p_batch_id,'status','cancelled');
end;
$function$;

create or replace function private.hwc_admin_list_staking_profit_batches(p_limit integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_admin uuid := (select auth.uid());
  v_rows jsonb;
begin
  if v_admin is null or not (
    public.admin_mgmt_has_permission('staking_management')
    or public.admin_mgmt_has_permission('position_management')
  ) then
    raise exception 'Staking Management permission required.' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',b.id,'percent',b.percent,'status',b.status,'created_at',b.created_at,
    'due_at',b.due_at,'processed_at',b.processed_at,
    'positions_processed',b.positions_processed,'total_usd',b.total_usd,
    'total_hdc',b.total_hdc,'exchange_rate_usd_to_hdc',b.exchange_rate_usd_to_hdc
  ) order by b.created_at desc),'[]'::jsonb)
  into v_rows
  from (
    select * from public.staking_profit_batches
    order by created_at desc limit greatest(1,least(coalesce(p_limit,30),100))
  ) b;
  return jsonb_build_object('batches',v_rows);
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
  v_batch_count integer:=0;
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
       set status='paid',processed_at=clock_timestamp(),
           positions_processed=(select count(*) from public.staking_profit_payouts where batch_id=b.id and status='paid'),
           total_hdc=coalesce((select sum(hdc_amount) from public.staking_profit_payouts where batch_id=b.id and status='paid'),0)
     where id=b.id;

    v_batch_count:=v_batch_count+1;
  end loop;
  return v_processed;
end;
$function$;

revoke all on function private.hwc_admin_create_staking_profit_batch(numeric) from public,anon,authenticated;
revoke all on function private.hwc_admin_cancel_staking_profit_batch(uuid) from public,anon,authenticated;
revoke all on function private.hwc_admin_list_staking_profit_batches(integer) from public,anon,authenticated;
revoke all on function private.hwc_process_pending_staking_profit_batches() from public,anon,authenticated;

create or replace function public.hwc_admin_create_staking_profit_batch(p_percent numeric)
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_admin_create_staking_profit_batch(p_percent); $function$;
create or replace function public.hwc_admin_cancel_staking_profit_batch(p_batch_id uuid)
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_admin_cancel_staking_profit_batch(p_batch_id); $function$;
create or replace function public.hwc_admin_list_staking_profit_batches(p_limit integer default 30)
returns jsonb language sql stable security definer set search_path to ''
as $function$ select private.hwc_admin_list_staking_profit_batches(p_limit); $function$;

revoke all on function public.hwc_admin_create_staking_profit_batch(numeric) from public,anon;
revoke all on function public.hwc_admin_cancel_staking_profit_batch(uuid) from public,anon;
revoke all on function public.hwc_admin_list_staking_profit_batches(integer) from public,anon;
grant execute on function public.hwc_admin_create_staking_profit_batch(numeric) to authenticated;
grant execute on function public.hwc_admin_cancel_staking_profit_batch(uuid) to authenticated;
grant execute on function public.hwc_admin_list_staking_profit_batches(integer) to authenticated;

create or replace function private.hwc_guard_referral_reward_stake_requirement()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_referral_rewards numeric(30,8);
  v_required_stake numeric(30,8);
begin
  if auth.uid() is not null
     and auth.uid()=new.user_id
     and new.balance_hwc<old.balance_hwc
     and new.staked_hwc<=old.staked_hwc then
    select coalesce(sum(wt.amount),0)
      into v_referral_rewards
    from public.wallet_transactions wt
    where wt.user_id=new.user_id
      and wt.asset='HDC'
      and wt.transaction_type='referral_reward'
      and wt.status='completed'
      and wt.amount>0;

    v_required_stake:=round(v_referral_rewards*0.50,8);
    if v_required_stake>0 and new.staked_hwc<v_required_stake then
      raise exception 'You must stake at least 50%% of your total referral rewards before spending or withdrawing HDC. Required: % HDC; currently staked: % HDC.',
        v_required_stake,new.staked_hwc using errcode='42501';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_guard_referral_reward_stake_requirement on public.wallets;
create trigger hwc_guard_referral_reward_stake_requirement
before update of balance_hwc on public.wallets
for each row execute function private.hwc_guard_referral_reward_stake_requirement();

-- New referral schedules use immediate payment by default; admins can switch to day-based distribution.
update public.referral_levels
set commission_percent=case level_no when 1 then 6 when 2 then 4 when 3 then 3 when 4 then 2 when 5 then 1 else commission_percent end,
    enabled=case when level_no between 1 and 5 then true when level_no>5 then false else enabled end,
    updated_at=clock_timestamp()
where level_no between 1 and 100;

update public.referral_settings
set distribution_enabled=false,distribution_days=360,updated_at=clock_timestamp()
where id=1;

do $cron$
declare v_job bigint;
begin
  select jobid into v_job from cron.job where jobname='hewad-staking-profit-auto-approval' limit 1;
  if v_job is not null then perform cron.unschedule(v_job); end if;
  perform cron.schedule('hewad-staking-profit-auto-approval','* * * * *',
    'select private.hwc_process_pending_staking_profit_batches();');
end;
$cron$;
