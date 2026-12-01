-- HEWAD COIN — AFN Wallet foundation: isolated policy, audited swaps, HesabPay deposits and AFN payouts.
alter table public.afn_wallet_settings
  add column if not exists swap_fee_percent numeric(5,2) not null default 1;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.afn_wallet_settings'::regclass
      and conname='afn_wallet_settings_swap_fee_percent_check'
  ) then
    alter table public.afn_wallet_settings
      add constraint afn_wallet_settings_swap_fee_percent_check
      check (swap_fee_percent between 0 and 100);
  end if;
end $$;

create table if not exists public.afn_wallet_policy_settings (
  id boolean primary key default true check (id),
  deposit_enabled boolean not null default false,
  deposit_min_amount numeric(18,2) not null default 1 check (deposit_min_amount >= 0),
  deposit_max_amount numeric(18,2) not null default 0 check (deposit_max_amount >= 0),
  deposit_max_24h_amount numeric(18,2) not null default 0 check (deposit_max_24h_amount >= 0),
  withdrawal_enabled boolean not null default false,
  withdrawal_min_amount numeric(18,2) not null default 1 check (withdrawal_min_amount >= 0),
  withdrawal_max_amount numeric(18,2) not null default 0 check (withdrawal_max_amount >= 0),
  withdrawal_max_24h_amount numeric(18,2) not null default 0 check (withdrawal_max_24h_amount >= 0),
  withdrawal_fee_percent numeric(5,2) not null default 1 check (withdrawal_fee_percent between 0 and 100),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
insert into public.afn_wallet_policy_settings(id) values(true) on conflict(id) do nothing;
alter table public.afn_wallet_policy_settings enable row level security;
revoke all on public.afn_wallet_policy_settings from anon, authenticated;
grant select on public.afn_wallet_policy_settings to service_role;
grant insert, update, select, delete on public.afn_wallet_policy_settings to service_role;

create table if not exists public.afn_wallet_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(18,2) not null check (amount > 0),
  currency text not null default 'AFN' check (currency='AFN'),
  provider text not null default 'HesabPay' check (provider='HesabPay'),
  provider_session_id text,
  checkout_url text,
  provider_transaction_id text,
  sender_account text,
  status text not null default 'pending' check (status in ('pending','paid','failed','expired')),
  failure_reason text,
  webhook_payload jsonb,
  expires_at timestamptz not null default (now()+interval '15 minutes'),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists afn_wallet_deposits_provider_transaction_uidx
  on public.afn_wallet_deposits(provider_transaction_id)
  where provider_transaction_id is not null;
create index if not exists afn_wallet_deposits_user_created_idx
  on public.afn_wallet_deposits(user_id,created_at desc);
alter table public.afn_wallet_deposits enable row level security;
drop policy if exists afn_wallet_deposits_select_owner_or_admin on public.afn_wallet_deposits;
create policy afn_wallet_deposits_select_owner_or_admin
  on public.afn_wallet_deposits for select to authenticated
  using (user_id=(select auth.uid()) or public.admin_mgmt_has_permission('deposit_management'));
revoke all on public.afn_wallet_deposits from anon, authenticated;
grant select on public.afn_wallet_deposits to authenticated;
grant all on public.afn_wallet_deposits to service_role;

create or replace function private.hwc_afn_wallet_rates()
returns jsonb language sql stable security definer set search_path to ''
as $function$
  select jsonb_build_object(
    'usd_to_afn',s.usd_to_afn,
    'hdc_to_usdt',s.hdc_to_usdt,
    'hdc_to_afn',s.usd_to_afn*s.hdc_to_usdt,
    'afn_to_hdc',1/(s.usd_to_afn*s.hdc_to_usdt),
    'swap_fee_percent',s.swap_fee_percent,
    'updated_at',s.updated_at
  )
  from public.afn_wallet_settings s where s.id=true
$function$;


create or replace function public.hwc_afn_wallet_rates()
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_afn_wallet_rates() $function$;
revoke all on function public.hwc_afn_wallet_rates() from public,anon;
grant execute on function public.hwc_afn_wallet_rates() to authenticated;

create or replace function private.hwc_get_afn_wallet_policy()
returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare p public.afn_wallet_policy_settings%rowtype; s public.afn_wallet_settings%rowtype;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required.'; end if;
  select * into p from public.afn_wallet_policy_settings where id=true;
  select * into s from public.afn_wallet_settings where id=true;
  return jsonb_build_object(
    'deposit_enabled',p.deposit_enabled,
    'deposit_min_amount',p.deposit_min_amount,
    'deposit_max_amount',p.deposit_max_amount,
    'deposit_max_24h_amount',p.deposit_max_24h_amount,
    'withdrawal_enabled',p.withdrawal_enabled,
    'withdrawal_min_amount',p.withdrawal_min_amount,
    'withdrawal_max_amount',p.withdrawal_max_amount,
    'withdrawal_max_24h_amount',p.withdrawal_max_24h_amount,
    'withdrawal_fee_percent',p.withdrawal_fee_percent,
    'swap_fee_percent',s.swap_fee_percent,
    'updated_at',greatest(p.updated_at,s.updated_at)
  );
end
$function$;

create or replace function public.hwc_get_afn_wallet_policy()
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_get_afn_wallet_policy() $function$;
revoke all on function public.hwc_get_afn_wallet_policy() from public,anon;
grant execute on function public.hwc_get_afn_wallet_policy() to authenticated;

create or replace function private.hwc_admin_update_afn_wallet_policy(
  p_deposit_enabled boolean,
  p_deposit_min_amount numeric,
  p_deposit_max_amount numeric,
  p_deposit_max_24h_amount numeric,
  p_withdrawal_enabled boolean,
  p_withdrawal_min_amount numeric,
  p_withdrawal_max_amount numeric,
  p_withdrawal_max_24h_amount numeric,
  p_withdrawal_fee_percent numeric,
  p_swap_fee_percent numeric
)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare u uuid:=(select auth.uid());
begin
  if u is null or not public.admin_mgmt_has_permission('settings') then
    raise exception 'Settings permission required.' using errcode='42501';
  end if;
  if p_deposit_min_amount is null or p_deposit_min_amount<0
    or p_deposit_max_amount is null or p_deposit_max_amount<0
    or p_deposit_max_24h_amount is null or p_deposit_max_24h_amount<0
    or p_withdrawal_min_amount is null or p_withdrawal_min_amount<0
    or p_withdrawal_max_amount is null or p_withdrawal_max_amount<0
    or p_withdrawal_max_24h_amount is null or p_withdrawal_max_24h_amount<0 then
    raise exception 'Limits cannot be negative.';
  end if;
  if p_withdrawal_fee_percent is null or p_withdrawal_fee_percent<0 or p_withdrawal_fee_percent>100
    or p_swap_fee_percent is null or p_swap_fee_percent<0 or p_swap_fee_percent>100 then
    raise exception 'Fee percentages must be between 0 and 100.';
  end if;
  if p_deposit_max_amount>0 and p_deposit_min_amount>p_deposit_max_amount then
    raise exception 'Deposit minimum cannot exceed the per-request maximum.';
  end if;
  if p_withdrawal_max_amount>0 and p_withdrawal_min_amount>p_withdrawal_max_amount then
    raise exception 'Withdrawal minimum cannot exceed the per-request maximum.';
  end if;
  update public.afn_wallet_policy_settings set
    deposit_enabled=coalesce(p_deposit_enabled,false),
    deposit_min_amount=p_deposit_min_amount,
    deposit_max_amount=p_deposit_max_amount,
    deposit_max_24h_amount=p_deposit_max_24h_amount,
    withdrawal_enabled=coalesce(p_withdrawal_enabled,false),
    withdrawal_min_amount=p_withdrawal_min_amount,
    withdrawal_max_amount=p_withdrawal_max_amount,
    withdrawal_max_24h_amount=p_withdrawal_max_24h_amount,
    withdrawal_fee_percent=p_withdrawal_fee_percent,
    updated_by=u,updated_at=now()
  where id=true;
  update public.afn_wallet_settings set swap_fee_percent=p_swap_fee_percent,updated_by=u,updated_at=now()
  where id=true;
  insert into public.admin_audit_logs(actor_user_id,action,details)
  values(u,'afn_wallet_policy_updated',jsonb_build_object(
    'deposit_enabled',p_deposit_enabled,'deposit_min_amount',p_deposit_min_amount,
    'deposit_max_amount',p_deposit_max_amount,'deposit_max_24h_amount',p_deposit_max_24h_amount,
    'withdrawal_enabled',p_withdrawal_enabled,'withdrawal_min_amount',p_withdrawal_min_amount,
    'withdrawal_max_amount',p_withdrawal_max_amount,'withdrawal_max_24h_amount',p_withdrawal_max_24h_amount,
    'withdrawal_fee_percent',p_withdrawal_fee_percent,'swap_fee_percent',p_swap_fee_percent
  ));
  return private.hwc_get_afn_wallet_policy();
end
$function$;

create or replace function public.hwc_admin_update_afn_wallet_policy(
  p_deposit_enabled boolean,
  p_deposit_min_amount numeric,
  p_deposit_max_amount numeric,
  p_deposit_max_24h_amount numeric,
  p_withdrawal_enabled boolean,
  p_withdrawal_min_amount numeric,
  p_withdrawal_max_amount numeric,
  p_withdrawal_max_24h_amount numeric,
  p_withdrawal_fee_percent numeric,
  p_swap_fee_percent numeric
)
returns jsonb language sql security definer set search_path to ''
as $function$
  select private.hwc_admin_update_afn_wallet_policy(
    p_deposit_enabled,p_deposit_min_amount,p_deposit_max_amount,p_deposit_max_24h_amount,
    p_withdrawal_enabled,p_withdrawal_min_amount,p_withdrawal_max_amount,p_withdrawal_max_24h_amount,
    p_withdrawal_fee_percent,p_swap_fee_percent
  )
$function$;
revoke all on function public.hwc_admin_update_afn_wallet_policy(boolean,numeric,numeric,numeric,boolean,numeric,numeric,numeric,numeric,numeric) from public,anon;
grant execute on function public.hwc_admin_update_afn_wallet_policy(boolean,numeric,numeric,numeric,boolean,numeric,numeric,numeric,numeric,numeric) to authenticated;

create or replace function private.hwc_afn_swap(p_direction text,p_amount numeric)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_uid uuid:=(select auth.uid());
  v_profile public.profiles%rowtype;
  v_s public.afn_wallet_settings%rowtype;
  v_wallet public.wallets%rowtype;
  v_amount numeric;
  v_fee_rate numeric;
  v_fee numeric;
  v_net numeric;
  v_rate numeric;
  v_output numeric;
  v_scale integer;
  v_source text;
  v_reference uuid:=gen_random_uuid();
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  if p_direction is null or p_direction not in ('AFN_TO_HDC','HDC_TO_AFN') then raise exception 'Invalid swap direction.'; end if;
  v_scale:=case when p_direction='AFN_TO_HDC' then 2 else 8 end;
  if p_amount is null or p_amount<=0 or p_amount>100000000000 then raise exception 'Enter a valid amount.'; end if;
  v_amount:=round(p_amount,v_scale);
  if v_amount<=0 then raise exception 'Enter a valid amount.'; end if;
  select * into v_profile from public.profiles where id=v_uid;
  if not found or v_profile.account_status<>'active' or v_profile.kyc_status<>'approved' then
    raise exception 'An active account with approved KYC is required for conversion.';
  end if;
  select * into v_s from public.afn_wallet_settings where id=true;
  if not found or v_s.usd_to_afn<=0 or v_s.hdc_to_usdt<=0 then
    raise exception 'AFN exchange rate is not configured.';
  end if;
  v_rate:=v_s.usd_to_afn*v_s.hdc_to_usdt;
  v_fee_rate:=coalesce(v_s.swap_fee_percent,1)/100;
  v_fee:=round(v_amount*v_fee_rate,v_scale);
  v_net:=round(v_amount-v_fee,v_scale);
  if v_net<=0 then raise exception 'Amount is too small after the conversion fee.'; end if;
  if p_direction='AFN_TO_HDC' then
    v_output:=round(v_net/v_rate,8);
    v_source:='AFN';
  else
    v_output:=round(v_net*v_rate,2);
    v_source:='HDC';
  end if;
  if v_output<=0 then raise exception 'Converted amount is too small.'; end if;

  insert into public.wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
  select * into v_wallet from public.wallets where user_id=v_uid for update;
  if not found then raise exception 'Wallet not found.'; end if;
  if p_direction='AFN_TO_HDC' then
    if v_wallet.balance_afn-coalesce(v_wallet.reserved_afn,0)-coalesce(v_wallet.staked_afn,0)<v_amount then
      raise exception 'Insufficient available AFN balance.';
    end if;
    update public.wallets set balance_afn=balance_afn-v_amount,balance_hwc=balance_hwc+v_output,updated_at=now()
      where user_id=v_uid;
  else
    if v_wallet.balance_hwc-coalesce(v_wallet.reserved_hwc,0)-coalesce(v_wallet.staked_hwc,0)<v_amount then
      raise exception 'Insufficient available HDC balance.';
    end if;
    update public.wallets set balance_hwc=balance_hwc-v_amount,balance_afn=balance_afn+v_output,updated_at=now()
      where user_id=v_uid;
  end if;

  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(v_uid,v_source,-v_net,'debit','completed','AFN Wallet swap · converted amount',v_reference::text,v_uid);
  if v_fee>0 then
    insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
    values(v_uid,v_source,-v_fee,'debit','completed','AFN Wallet swap · fee',v_reference::text,v_uid);
    insert into private.platform_fee_ledger(reference,fee_type,asset,gross_amount,fee_rate,fee_amount,net_amount,charged_user_id)
    values(v_reference::text,'conversion',v_source,v_amount,v_fee_rate,v_fee,v_net,v_uid);
  end if;
  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(v_uid,case when p_direction='AFN_TO_HDC' then 'HDC' else 'AFN' end,v_output,'credit','completed','AFN Wallet swap · received',v_reference::text,v_uid);

  return jsonb_build_object(
    'success',true,'direction',p_direction,'input',v_amount,'fee',v_fee,
    'fee_percent',v_fee_rate*100,'net_input',v_net,'output',v_output,
    'rate_hdc_afn',v_rate,'reference',v_reference
  );
end
$function$;

create or replace function public.hwc_afn_swap(p_direction text,p_amount numeric)
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_afn_swap(p_direction,p_amount) $function$;
revoke all on function public.hwc_afn_swap(text,numeric) from public,anon;
grant execute on function public.hwc_afn_swap(text,numeric) to authenticated;

create or replace function private.hwc_afn_withdraw_request(
  p_amount numeric,p_account text,p_request_key uuid
)
returns uuid language plpgsql security definer set search_path to ''
as $function$
declare
  u uuid:=(select auth.uid());
  pr public.profiles%rowtype;
  pol public.afn_wallet_policy_settings%rowtype;
  w public.wallets%rowtype;
  rid uuid;
  amt numeric;
  fee numeric;
  net numeric;
  used numeric:=0;
begin
  if u is null then raise exception 'Authentication required.'; end if;
  if p_request_key is not null then
    perform pg_advisory_xact_lock(hashtextextended(u::text||':'||p_request_key::text,0));
    select id into rid from public.withdrawal_requests where user_id=u and request_key=p_request_key;
    if rid is not null then return rid; end if;
  end if;
  if p_amount is null or p_amount<=0 then raise exception 'Enter a valid AFN amount.'; end if;
  amt:=round(p_amount,2);
  if amt<=0 then raise exception 'Enter a valid AFN amount.'; end if;
  if p_account is null or length(trim(p_account))<5 or length(trim(p_account))>120 then
    raise exception 'Enter a valid HesabPay wallet number or payout account.';
  end if;
  select * into pr from public.profiles where id=u;
  if not found or pr.account_status<>'active' or pr.kyc_status<>'approved' then
    raise exception 'An active account with approved KYC is required for withdrawal.';
  end if;
  select * into pol from public.afn_wallet_policy_settings where id=true;
  if not found or not pol.withdrawal_enabled then raise exception 'AFN withdrawals are temporarily unavailable.'; end if;
  if amt<pol.withdrawal_min_amount then raise exception 'Minimum AFN withdrawal is % AFN.',pol.withdrawal_min_amount; end if;
  if pol.withdrawal_max_amount>0 and amt>pol.withdrawal_max_amount then
    raise exception 'Maximum AFN withdrawal per request is % AFN.',pol.withdrawal_max_amount;
  end if;
  perform 1 from public.wallets where user_id=u for update;
  if not found then raise exception 'Wallet not found.'; end if;
  if pol.withdrawal_max_24h_amount>0 then
    select coalesce(sum(amount),0) into used from public.withdrawal_requests
      where user_id=u and asset='AFN' and created_at>=now()-interval '24 hours'
        and status in ('pending','approved','completed');
    if used+amt>pol.withdrawal_max_24h_amount then
      raise exception 'Rolling 24-hour AFN withdrawal limit exceeded. Remaining: % AFN.',
        greatest(0,pol.withdrawal_max_24h_amount-used);
    end if;
  end if;
  select * into w from public.wallets where user_id=u for update;
  if w.balance_afn-coalesce(w.reserved_afn,0)-coalesce(w.staked_afn,0)<amt then
    raise exception 'Insufficient available AFN balance.';
  end if;
  fee:=round(amt*pol.withdrawal_fee_percent/100,2);
  net:=round(amt-fee,2);
  if net<=0 then raise exception 'Amount is too small after the withdrawal fee.'; end if;
  update public.wallets set reserved_afn=reserved_afn+amt,updated_at=now() where user_id=u;
  insert into public.withdrawal_requests(
    user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key
  ) values (
    u,'AFN',amt,'ACCOUNT PAY',trim(p_account),'ACCOUNT PAY',
    pol.withdrawal_fee_percent/100,fee,net,p_request_key
  ) returning id into rid;
  insert into public.notifications(user_id,title,body,notification_type)
  values(u,'AFN withdrawal request submitted',
    'Your AFN withdrawal request is awaiting administrator review.','withdrawal');
  return rid;
end
$function$;

create or replace function private.hwc_afn_withdraw_request(p_amount numeric,p_account text)
returns uuid language sql security definer set search_path to ''
as $function$ select private.hwc_afn_withdraw_request(p_amount,p_account,null::uuid) $function$;

create or replace function public.hwc_afn_withdraw_request(p_amount numeric,p_account text,p_request_key uuid)
returns uuid language sql security definer set search_path to ''
as $function$ select private.hwc_afn_withdraw_request(p_amount,p_account,p_request_key) $function$;
create or replace function public.hwc_afn_withdraw_request(p_amount numeric,p_account text)
returns uuid language sql security definer set search_path to ''
as $function$ select private.hwc_afn_withdraw_request(p_amount,p_account) $function$;
revoke all on function public.hwc_afn_withdraw_request(numeric,text,uuid) from public,anon;
revoke all on function public.hwc_afn_withdraw_request(numeric,text) from public,anon;
grant execute on function public.hwc_afn_withdraw_request(numeric,text,uuid) to authenticated;
grant execute on function public.hwc_afn_withdraw_request(numeric,text) to authenticated;

create or replace function private.hwc_credit_hesabpay_afn_deposit(
  p_order_id uuid,p_transaction_id text,p_amount numeric,p_sender_account text,p_payload jsonb
)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare d public.afn_wallet_deposits%rowtype;
begin
  if p_order_id is null or p_transaction_id is null or length(trim(p_transaction_id))<3 then
    raise exception 'Invalid HesabPay payment reference.';
  end if;
  select * into d from public.afn_wallet_deposits where id=p_order_id for update;
  if not found then raise exception 'AFN deposit order not found.'; end if;
  if d.status='paid' and d.provider_transaction_id=p_transaction_id then
    return jsonb_build_object('success',true,'already_processed',true,'order_id',d.id);
  end if;
  if d.status<>'pending' then raise exception 'This AFN deposit order is not pending.'; end if;
  if p_amount is null or round(p_amount,2)<>d.amount then raise exception 'HesabPay payment amount does not match the deposit order.'; end if;
  if exists(select 1 from public.afn_wallet_deposits where provider_transaction_id=trim(p_transaction_id) and id<>d.id) then
    raise exception 'This HesabPay transaction has already been used.';
  end if;
  insert into public.wallets(user_id) values(d.user_id) on conflict(user_id) do nothing;
  update public.wallets set balance_afn=balance_afn+d.amount,updated_at=now() where user_id=d.user_id;
  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(d.user_id,'AFN',d.amount,'deposit','completed','HesabPay AFN deposit',d.id::text,d.user_id);
  update public.afn_wallet_deposits set status='paid',provider_transaction_id=trim(p_transaction_id),
    sender_account=nullif(trim(coalesce(p_sender_account,'')),''),webhook_payload=p_payload,
    paid_at=now(),updated_at=now(),failure_reason=null where id=d.id;
  insert into public.notifications(user_id,title,body,notification_type)
  values(d.user_id,'AFN deposit completed','Your HesabPay payment was verified and your AFN wallet has been credited.','deposit');
  return jsonb_build_object('success',true,'already_processed',false,'order_id',d.id,'credited_amount',d.amount);
end
$function$;

create or replace function private.hwc_mark_hesabpay_afn_deposit_failed(
  p_order_id uuid,p_reason text,p_payload jsonb
)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare d public.afn_wallet_deposits%rowtype;
begin
  select * into d from public.afn_wallet_deposits where id=p_order_id for update;
  if not found then raise exception 'AFN deposit order not found.'; end if;
  if d.status='paid' then return jsonb_build_object('success',true,'already_paid',true); end if;
  if d.status='pending' then
    update public.afn_wallet_deposits set status='failed',
      failure_reason=left(coalesce(p_reason,'Payment failed'),500),
      webhook_payload=p_payload,updated_at=now() where id=d.id;
  end if;
  return jsonb_build_object('success',true,'status','failed');
end
$function$;

create or replace function public.hwc_credit_hesabpay_afn_deposit(
  p_order_id uuid,p_transaction_id text,p_amount numeric,p_sender_account text,p_payload jsonb
)
returns jsonb language sql security definer set search_path to ''
as $function$
  select private.hwc_credit_hesabpay_afn_deposit(p_order_id,p_transaction_id,p_amount,p_sender_account,p_payload)
$function$;
create or replace function public.hwc_mark_hesabpay_afn_deposit_failed(
  p_order_id uuid,p_reason text,p_payload jsonb
)
returns jsonb language sql security definer set search_path to ''
as $function$
  select private.hwc_mark_hesabpay_afn_deposit_failed(p_order_id,p_reason,p_payload)
$function$;
revoke all on function public.hwc_credit_hesabpay_afn_deposit(uuid,text,numeric,text,jsonb) from public,anon,authenticated;
revoke all on function public.hwc_mark_hesabpay_afn_deposit_failed(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.hwc_credit_hesabpay_afn_deposit(uuid,text,numeric,text,jsonb) to service_role;
grant execute on function public.hwc_mark_hesabpay_afn_deposit_failed(uuid,text,jsonb) to service_role;

