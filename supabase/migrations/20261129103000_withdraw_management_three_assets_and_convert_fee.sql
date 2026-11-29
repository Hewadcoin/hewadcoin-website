-- HEWAD COIN: separate per-request withdrawal maximum from the internal rolling 24-hour cap,
-- and make conversion fees administrator-configurable per source asset.

alter table public.withdrawal_policy_settings
  add column if not exists max_amount numeric(28,8) not null default 0,
  add column if not exists no_rolling_24h_maximum boolean not null default true;

-- Preserve the existing rolling 24-hour policy, but free the existing no_maximum
-- switch for the new single-request maximum requested by the administrator.
update public.withdrawal_policy_settings
set no_rolling_24h_maximum = no_maximum,
    no_maximum = true,
    max_amount = 0;

alter table public.withdrawal_policy_settings
  add constraint withdrawal_policy_settings_max_amount_check check (max_amount >= 0);

create or replace function private.hwc_get_withdrawal_policy(p_asset text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare s public.withdrawal_policy_settings%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  if upper(coalesce(p_asset,'')) not in ('USD','USDT','HDC','AFN') then
    raise exception 'Unknown asset.';
  end if;
  select * into s
  from public.withdrawal_policy_settings
  where asset = case when upper(p_asset)='USDT' then 'USD' else upper(p_asset) end;
  if not found then raise exception 'Withdrawal settings unavailable.'; end if;
  return jsonb_build_object(
    'asset',s.asset,
    'fee_percent',s.fee_rate*100,
    'no_fee',s.no_fee,
    'min_amount',s.min_amount,
    'no_minimum',s.no_minimum,
    'max_amount',s.max_amount,
    'max_24h_amount',s.max_amount,
    'no_maximum',s.no_maximum,
    'updated_at',s.updated_at
  );
end
$function$;

create or replace function private.hwc_admin_update_withdrawal_policy(
  p_asset text,
  p_fee_percent numeric,
  p_no_fee boolean,
  p_min_amount numeric,
  p_no_minimum boolean,
  p_max_24h_amount numeric,
  p_no_maximum boolean
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  a text := upper(coalesce(p_asset,''));
  u uuid := (select auth.uid());
begin
  if u is null or not public.admin_mgmt_has_permission('withdraw_management') then
    raise exception 'Withdraw Management permission required.' using errcode='42501';
  end if;
  if a not in ('USD','HDC','AFN') then raise exception 'Invalid asset.'; end if;
  if p_fee_percent is null or p_fee_percent < 0 or p_fee_percent > 100 then
    raise exception 'Fee must be between 0%% and 100%%.';
  end if;
  if p_min_amount is null or p_min_amount < 0 or p_max_24h_amount is null or p_max_24h_amount < 0 then
    raise exception 'Limits cannot be negative.';
  end if;
  if not coalesce(p_no_minimum,false) and p_min_amount <= 0 then
    raise exception 'Set a positive minimum or turn off Minimum Withdrawal.';
  end if;
  if not coalesce(p_no_maximum,false) and p_max_24h_amount <= 0 then
    raise exception 'Set a positive maximum or turn off Maximum Withdrawal.';
  end if;
  if not coalesce(p_no_minimum,false) and not coalesce(p_no_maximum,false)
     and p_max_24h_amount > 0 and p_min_amount > p_max_24h_amount then
    raise exception 'Minimum cannot exceed maximum.';
  end if;

  insert into public.withdrawal_policy_settings(
    asset,fee_rate,no_fee,min_amount,no_minimum,max_amount,no_maximum,updated_by,updated_at
  )
  values(
    a,p_fee_percent/100,coalesce(p_no_fee,false),p_min_amount,coalesce(p_no_minimum,false),
    p_max_24h_amount,coalesce(p_no_maximum,false),u,now()
  )
  on conflict(asset) do update set
    fee_rate=excluded.fee_rate,
    no_fee=excluded.no_fee,
    min_amount=excluded.min_amount,
    no_minimum=excluded.no_minimum,
    max_amount=excluded.max_amount,
    no_maximum=excluded.no_maximum,
    updated_by=u,
    updated_at=now();

  insert into public.admin_audit_logs(actor_user_id,action,details)
  values(u,'withdrawal_policy_updated',jsonb_build_object(
    'asset',a,'fee_percent',p_fee_percent,'fee_enabled',not p_no_fee,
    'min_amount',p_min_amount,'minimum_enabled',not p_no_minimum,
    'max_amount',p_max_24h_amount,'maximum_enabled',not p_no_maximum
  ));
  return private.hwc_get_withdrawal_policy(a);
end
$function$;

-- Preserve the existing internal rolling-24-hour cap while applying the admin maximum
-- only to an individual request. Minimum OFF permits a one-unit withdrawal.
create or replace function private.hwc_create_withdrawal_request(
  p_asset text,
  p_amount numeric,
  p_withdrawal_method text,
  p_destination text,
  p_request_key uuid default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  u uuid := (select auth.uid());
  kyc text;
  st text;
  rid uuid;
  used numeric := 0;
  fee_rate numeric := 0;
  fee numeric := 0;
  net numeric := 0;
  mn numeric := 0;
  mx numeric := 0;
  rolling_max numeric := 0;
  nofee boolean := false;
  nomin boolean := true;
  nomax boolean := true;
  no_rolling boolean := true;
  amt numeric;
  required_min numeric := 1;
begin
  if u is null then raise exception 'Authentication required.'; end if;
  if upper(coalesce(p_asset,'')) not in ('USD','USDT') then
    raise exception 'Only USDT withdrawals are currently available on BEP20.';
  end if;

  if p_request_key is not null then
    perform pg_advisory_xact_lock(hashtextextended(u::text||':'||p_request_key::text,0));
    select id into rid from public.withdrawal_requests
    where user_id=u and request_key=p_request_key;
    if rid is not null then return rid; end if;
  end if;

  if p_amount is null or p_amount <= 0 then raise exception 'Enter a valid amount.'; end if;
  if upper(coalesce(trim(p_withdrawal_method),'')) <> 'BEP20' then
    raise exception 'Only BEP20 network is supported.';
  end if;
  if p_destination is null or trim(p_destination) !~ '^0x[a-fA-F0-9]{40}$' then
    raise exception 'Enter a valid BEP20 wallet address.';
  end if;

  select kyc_status,account_status into kyc,st
  from public.profiles where id=u;
  if st is distinct from 'active' then raise exception 'Your account must be active to withdraw.'; end if;
  if kyc is distinct from 'approved' then raise exception 'KYC verification must be approved before withdrawal.'; end if;

  select fee_rate,no_fee,min_amount,no_minimum,max_amount,no_maximum,
         max_24h_amount,no_rolling_24h_maximum
  into fee_rate,nofee,mn,nomin,mx,nomax,rolling_max,no_rolling
  from public.withdrawal_policy_settings where asset='USD';
  if not found then raise exception 'Withdrawal settings unavailable.'; end if;

  required_min := case when nomin then 1 else greatest(1,mn) end;
  amt := round(p_amount,8);
  if amt < required_min then raise exception 'Minimum withdrawal is % USDT.',required_min; end if;
  if not nomax and mx > 0 and amt > mx then
    raise exception 'Maximum withdrawal per request is % USDT.',mx;
  end if;

  perform 1 from public.wallets where user_id=u for update;
  if not found then raise exception 'Wallet not found.'; end if;

  if not no_rolling and rolling_max > 0 then
    select coalesce(sum(amount),0) into used
    from public.withdrawal_requests
    where user_id=u and asset='USD'
      and created_at >= now()-interval '24 hours'
      and status in ('pending','approved','completed');
    if used+amt > rolling_max then
      raise exception 'Rolling 24-hour limit exceeded. Remaining: % USDT.',
        greatest(0,rolling_max-used);
    end if;
  end if;

  if not exists(
    select 1 from public.wallets
    where user_id=u and balance_usd-reserved_usd-staked_usd >= amt
  ) then raise exception 'Insufficient available USDT balance.'; end if;

  fee := case when nofee then 0 else round(amt*fee_rate,8) end;
  net := round(amt-fee,8);
  update public.wallets set reserved_usd=reserved_usd+amt,updated_at=now() where user_id=u;

  insert into public.withdrawal_requests(
    user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key
  )
  values(
    u,'USD',amt,'BEP20',trim(p_destination),'BEP20',
    case when nofee then 0 else fee_rate end,fee,net,p_request_key
  )
  returning id into rid;

  insert into public.notifications(user_id,title,body,notification_type)
  values(u,'Withdrawal request submitted',
    'Your BEP20 USDT withdrawal request has been sent for administrator review.','withdrawal');
  return rid;
end
$function$;

-- Conversion fee policy is configured by the asset being converted FROM.
create table if not exists public.convert_fee_policy_settings(
  base_asset text primary key check(base_asset in ('USD','HDC','AFN')),
  fee_rate numeric(10,6) not null default 0.01 check(fee_rate between 0 and 1),
  fee_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table public.convert_fee_policy_settings enable row level security;
revoke all on public.convert_fee_policy_settings from anon,authenticated;
insert into public.convert_fee_policy_settings(base_asset,fee_rate,fee_enabled)
values ('USD',0.01,true),('HDC',0.01,true),('AFN',0.01,true)
on conflict(base_asset) do nothing;

alter table private.platform_fee_ledger
  drop constraint if exists platform_fee_ledger_fee_type_check;
alter table private.platform_fee_ledger
  add constraint platform_fee_ledger_fee_type_check
  check(fee_type in ('internal_transfer','withdrawal','conversion'));

create or replace function private.hwc_get_convert_fee_policy(p_asset text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare s public.convert_fee_policy_settings%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  if upper(coalesce(p_asset,'')) not in ('USD','USDT','HDC','AFN') then raise exception 'Unknown asset.'; end if;
  select * into s from public.convert_fee_policy_settings
  where base_asset=case when upper(p_asset)='USDT' then 'USD' else upper(p_asset) end;
  if not found then raise exception 'Conversion fee settings unavailable.'; end if;
  return jsonb_build_object(
    'asset',s.base_asset,
    'fee_percent',s.fee_rate*100,
    'fee_enabled',s.fee_enabled,
    'updated_at',s.updated_at
  );
end
$function$;

create or replace function private.hwc_admin_update_convert_fee_policy(
  p_asset text,
  p_fee_percent numeric,
  p_fee_enabled boolean
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  a text := upper(coalesce(p_asset,''));
  u uuid := (select auth.uid());
begin
  if u is null or not public.admin_mgmt_has_permission('withdraw_management') then
    raise exception 'Withdraw Management permission required.' using errcode='42501';
  end if;
  if a not in ('USD','HDC','AFN') then raise exception 'Invalid asset.'; end if;
  if p_fee_percent is null or p_fee_percent < 0 or p_fee_percent > 100 then
    raise exception 'Conversion fee must be between 0%% and 100%%.';
  end if;
  insert into public.convert_fee_policy_settings(base_asset,fee_rate,fee_enabled,updated_by,updated_at)
  values(a,p_fee_percent/100,coalesce(p_fee_enabled,false),u,now())
  on conflict(base_asset) do update set
    fee_rate=excluded.fee_rate,
    fee_enabled=excluded.fee_enabled,
    updated_by=u,
    updated_at=now();
  insert into public.admin_audit_logs(actor_user_id,action,details)
  values(u,'convert_fee_policy_updated',jsonb_build_object(
    'asset',a,'fee_percent',p_fee_percent,'fee_enabled',p_fee_enabled
  ));
  return private.hwc_get_convert_fee_policy(a);
end
$function$;

create or replace function private.hwc_convert_assets(
  p_base_asset text,
  p_quote_asset text,
  p_amount numeric
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_rate numeric;
  v_fee_rate numeric := 0;
  v_fee_enabled boolean := false;
  v_fee numeric;
  v_net_input numeric;
  v_received numeric;
  v_ref uuid := gen_random_uuid();
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  if not (
    (p_base_asset='USD' and p_quote_asset='HDC') or
    (p_base_asset='HDC' and p_quote_asset='USD')
  ) then
    raise exception 'Only USDT and HDC conversion is supported.';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then
    raise exception 'Invalid conversion amount.';
  end if;

  select er.rate into v_rate
  from public.exchange_rates er
  where er.base_asset=p_base_asset and er.quote_asset=p_quote_asset and er.active=true;
  if v_rate is null or v_rate <= 0 then
    raise exception 'This conversion rate has not been configured by the administrator yet.';
  end if;

  select fee_rate,fee_enabled into v_fee_rate,v_fee_enabled
  from public.convert_fee_policy_settings where base_asset=p_base_asset;
  if not found then raise exception 'Conversion fee settings unavailable.'; end if;

  if not v_fee_enabled then v_fee_rate:=0; end if;
  v_fee:=round(p_amount*v_fee_rate,8);
  v_net_input:=round(p_amount-v_fee,8);
  if v_net_input<=0 then raise exception 'Amount is too small after the conversion fee.'; end if;
  v_received:=round(v_net_input*v_rate,8);
  if v_received<=0 then raise exception 'Converted amount is too small.'; end if;

  insert into public.wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
  perform 1 from public.wallets where user_id=v_uid for update;

  if p_base_asset='HDC' then
    update public.wallets
    set balance_hwc=balance_hwc-round(p_amount,8),updated_at=now()
    where user_id=v_uid and balance_hwc-coalesce(reserved_hwc,0)>=round(p_amount,8);
  else
    update public.wallets
    set balance_usd=balance_usd-round(p_amount,8),updated_at=now()
    where user_id=v_uid and balance_usd-coalesce(reserved_usd,0)>=round(p_amount,8);
  end if;
  if not found then raise exception 'Insufficient available balance.'; end if;

  if p_quote_asset='HDC' then
    update public.wallets set balance_hwc=balance_hwc+v_received,updated_at=now() where user_id=v_uid;
  else
    update public.wallets set balance_usd=balance_usd+v_received,updated_at=now() where user_id=v_uid;
  end if;

  insert into public.wallet_transactions
    (user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values
    (v_uid,p_base_asset,-v_net_input,'debit','completed','Asset conversion amount (after fee)',v_ref::text,v_uid),
    (v_uid,p_base_asset,-v_fee,'debit','completed','Asset conversion fee',v_ref::text,v_uid),
    (v_uid,p_quote_asset,v_received,'credit','completed','Asset conversion received (fee deducted)',v_ref::text,v_uid);

  if v_fee>0 then
    insert into private.platform_fee_ledger(
      reference,fee_type,asset,gross_amount,fee_rate,fee_amount,net_amount,charged_user_id
    )
    values(v_ref::text,'conversion',p_base_asset,p_amount,v_fee_rate,v_fee,v_net_input,v_uid);
  end if;

  return jsonb_build_object(
    'success',true,'rate',v_rate,'fee_percent',v_fee_rate*100,'fee_enabled',v_fee_enabled,
    'fee',v_fee,'net_input',v_net_input,'received',v_received,'reference',v_ref
  );
end
$function$;

create or replace function public.hwc_get_convert_fee_policy(p_asset text)
returns jsonb
language sql
security definer
set search_path to ''
as $function$ select private.hwc_get_convert_fee_policy(p_asset); $function$;

create or replace function public.hwc_admin_update_convert_fee_policy(
  p_asset text,p_fee_percent numeric,p_fee_enabled boolean
)
returns jsonb
language sql
security definer
set search_path to ''
as $function$
  select private.hwc_admin_update_convert_fee_policy(p_asset,p_fee_percent,p_fee_enabled);
$function$;

revoke all on function private.hwc_get_withdrawal_policy(text) from public,anon;
revoke all on function private.hwc_admin_update_withdrawal_policy(text,numeric,boolean,numeric,boolean,numeric,boolean) from public,anon;
revoke all on function private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) from public,anon;
revoke all on function private.hwc_get_convert_fee_policy(text) from public,anon;
revoke all on function private.hwc_admin_update_convert_fee_policy(text,numeric,boolean) from public,anon;
revoke all on function private.hwc_convert_assets(text,text,numeric) from public,anon;
grant execute on function private.hwc_get_withdrawal_policy(text) to authenticated;
grant execute on function private.hwc_admin_update_withdrawal_policy(text,numeric,boolean,numeric,boolean,numeric,boolean) to authenticated;
grant execute on function private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) to authenticated;
grant execute on function private.hwc_get_convert_fee_policy(text) to authenticated;
grant execute on function private.hwc_admin_update_convert_fee_policy(text,numeric,boolean) to authenticated;
grant execute on function private.hwc_convert_assets(text,text,numeric) to authenticated;

create or replace function public.hwc_get_withdrawal_policy(p_asset text)
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_get_withdrawal_policy(p_asset); $function$;

create or replace function public.hwc_admin_update_withdrawal_policy(
  p_asset text,p_fee_percent numeric,p_no_fee boolean,p_min_amount numeric,
  p_no_minimum boolean,p_max_24h_amount numeric,p_no_maximum boolean
)
returns jsonb language sql security definer set search_path to ''
as $function$
  select private.hwc_admin_update_withdrawal_policy(
    p_asset,p_fee_percent,p_no_fee,p_min_amount,p_no_minimum,p_max_24h_amount,p_no_maximum
  );
$function$;

revoke all on function public.hwc_get_withdrawal_policy(text) from public,anon;
revoke all on function public.hwc_admin_update_withdrawal_policy(text,numeric,boolean,numeric,boolean,numeric,boolean) from public,anon;
revoke all on function public.hwc_create_withdrawal_request(text,numeric,text,text,uuid) from public,anon;
revoke all on function public.hwc_get_convert_fee_policy(text) from public,anon;
revoke all on function public.hwc_admin_update_convert_fee_policy(text,numeric,boolean) from public,anon;
revoke all on function public.hwc_convert_assets(text,text,numeric) from public,anon;
grant execute on function public.hwc_get_withdrawal_policy(text) to authenticated;
grant execute on function public.hwc_admin_update_withdrawal_policy(text,numeric,boolean,numeric,boolean,numeric,boolean) to authenticated;
grant execute on function public.hwc_create_withdrawal_request(text,numeric,text,text,uuid) to authenticated;
grant execute on function public.hwc_get_convert_fee_policy(text) to authenticated;
grant execute on function public.hwc_admin_update_convert_fee_policy(text,numeric,boolean) to authenticated;
grant execute on function public.hwc_convert_assets(text,text,numeric) to authenticated;
