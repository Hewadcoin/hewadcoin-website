-- HEWAD COIN Site Control: durable feature registry and audited admin controls.
create table if not exists public.site_feature_controls (
  feature_key text primary key,
  scope text not null check (scope in ('dashboard','site')),
  parent_key text references public.site_feature_controls(feature_key) on delete restrict,
  label text not null,
  description text not null default '',
  status text not null default 'on' check (status in ('on','off','coming_soon')),
  settings jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_feature_control_audit (
  id bigint generated always as identity primary key,
  feature_key text not null,
  old_status text,
  new_status text not null,
  old_settings jsonb not null default '{}'::jsonb,
  new_settings jsonb not null default '{}'::jsonb,
  changed_by uuid references auth.users(id) on delete set null,
  old_label text,
  new_label text,
  old_description text,
  new_description text,
  changed_at timestamptz not null default now()
);

alter table public.site_feature_control_audit add column if not exists old_label text;
alter table public.site_feature_control_audit add column if not exists new_label text;
alter table public.site_feature_control_audit add column if not exists old_description text;
alter table public.site_feature_control_audit add column if not exists new_description text;

alter table public.site_feature_controls enable row level security;
alter table public.site_feature_control_audit enable row level security;
revoke all on public.site_feature_controls from anon, authenticated;
revoke all on public.site_feature_control_audit from anon, authenticated;

insert into public.site_feature_controls
(feature_key,scope,parent_key,label,description,sort_order)
values
('dashboard','dashboard',null,'Dashboard','Main dashboard entry and navigation',10),
('dashboard.convert','dashboard','dashboard','Convert','Currency conversion dashboard entry',10),
('dashboard.send_hdc','dashboard','dashboard','Send Hewad','Internal HDC transfer dashboard entry',20),
('dashboard.deposit','dashboard','dashboard','Deposit','Deposit dashboard entry',30),
('dashboard.staking','dashboard','dashboard','Staking','Staking dashboard entry',40),
('dashboard.withdraw','dashboard','dashboard','Withdraw','Withdrawal dashboard entry',50),
('dashboard.gift','dashboard','dashboard','Gift','Gift dashboard entry',60),
('dashboard.mining','dashboard','dashboard','Mining','Mining dashboard entry',70),
('dashboard.ambassador','dashboard','dashboard','Ambassador','Ambassador dashboard entry',80),
('dashboard.leaderboard','dashboard','dashboard','Leaderboard','Leaderboard dashboard entry',90),
('dashboard.afn_wallet','dashboard','dashboard','AFN Wallet','AFN wallet dashboard entry',100),
('dashboard.withdrawal_stats','dashboard','dashboard','Withdrawal Stats','Withdrawal statistics dashboard entry',110),
('dashboard.wallet','dashboard','dashboard','Wallet','Wallet dashboard entry',120),
('dashboard.transactions','dashboard','dashboard','Transactions','Transaction history dashboard entry',130),
('dashboard.social_media','dashboard','dashboard','Social Media','Social media dashboard entry',140),
('dashboard.referral','dashboard','dashboard','Referral','Referral dashboard entry',150),
('dashboard.support','dashboard','dashboard','Support','Support dashboard section',160),
('dashboard.profile','dashboard','dashboard','Profile','Member profile section',170),
('site.home','site',null,'Home Page','Public website home page',10),
('site.registration','site',null,'Registration','New member registration',20),
('site.login','site',null,'Login','Member sign-in',30),
('site.wallet','site',null,'Wallet','Wallet module master control',40),
('site.wallet.usdt_balance','site','site.wallet','USDT Balance','USDT wallet balance display and use',10),
('site.wallet.hdc_balance','site','site.wallet','HDC Balance','HDC wallet balance display and use',20),
('site.wallet.afn_balance','site','site.wallet','AFN Balance','AFN wallet balance display and use',30),
('site.wallet.deposit','site','site.wallet','Deposit','Deposit entry point',40),
('site.wallet.withdraw','site','site.wallet','Withdraw','Withdrawal entry point',50),
('site.wallet.send_hdc','site','site.wallet','Send HDC','Internal HDC transfer',60),
('site.wallet.history','site','site.wallet','Transaction History','Wallet transaction history',70),
('site.wallet.deposit.usdt','site','site.wallet.deposit','USDT Deposit','USDT BEP20 deposit',10),
('site.wallet.deposit.afn','site','site.wallet.deposit','AFN Deposit','AFN deposit request and review',20),
('site.wallet.deposit.history','site','site.wallet.deposit','Deposit History','Deposit history',30),
('site.wallet.deposit.approval','site','site.wallet.deposit','Deposit Approval','Administrator deposit approval',40),
('site.wallet.withdraw.usdt','site','site.wallet.withdraw','USDT Withdraw','USDT withdrawal',10),
('site.wallet.withdraw.afn','site','site.wallet.withdraw','AFN Withdraw','AFN withdrawal',20),
('site.wallet.withdraw.hdc','site','site.wallet.withdraw','HDC Withdraw','HDC withdrawal',30),
('site.wallet.withdraw.requests','site','site.wallet.withdraw','Withdrawal Requests','Withdrawal request workflow',40),
('site.staking','site',null,'Staking','Staking module master control',70),
('site.staking.create','site','site.staking','Create Position','Create a staking position',10),
('site.staking.positions','site','site.staking','My Positions','Member staking positions',20),
('site.staking.profit','site','site.staking','Profit Distribution','Staking profit distribution',30),
('site.staking.loss','site','site.staking','Loss Distribution','Staking loss distribution',40),
('site.staking.unlock','site','site.staking','Maturity / Unlock','Matured staking position unlock',50),
('site.mining','site',null,'Mining','Mining module master control',80),
('site.mining.start','site','site.mining','Start Mining','Start or continue mining',10),
('site.mining.rewards','site','site.mining','Mining Rewards','Mining rewards',20),
('site.referral','site',null,'Referral','Referral module master control',90),
('site.referral.link','site','site.referral','Referral Link','Member referral link',10),
('site.referral.level1','site','site.referral','Level 1 Rewards','First-level referral rewards',20),
('site.referral.level2','site','site.referral','Level 2 Rewards','Second-level referral rewards',30),
('site.referral.level3','site','site.referral','Level 3 Rewards','Third-level referral rewards',40),
('site.gift','site',null,'Gift','Gift module master control',100),
('site.gift.daily','site','site.gift','Daily Gift','Daily gift claim',10),
('site.gift.code','site','site.gift','Gift Code','Gift code redemption',20),
('site.profile','site',null,'Profile','Profile module master control',110),
('site.profile.kyc','site','site.profile','KYC Verification','KYC submission and status',10),
('site.profile.telegram','site','site.profile','Telegram Bot','Telegram account linking',20),
('site.support','site',null,'Support','Support module master control',120),
('site.support.tickets','site','site.support','Support Tickets','Create and view support tickets',10),
('site.notifications','site',null,'Notifications','Member notification center',130),
('site.settings','site',null,'Settings','Website preferences and settings',140)
on conflict (feature_key) do nothing;

create or replace function public.hwc_site_control_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'feature_key',f.feature_key,'scope',f.scope,'parent_key',f.parent_key,
      'label',f.label,'description',f.description,'status',f.status,
      'settings',f.settings,'sort_order',f.sort_order,'updated_at',f.updated_at
    ) order by f.scope,f.sort_order,f.feature_key)
    from public.site_feature_controls f
  ),'[]'::jsonb);
end;
$$;

create or replace function public.hwc_site_control_set(
  p_feature_key text,
  p_status text,
  p_settings jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.site_feature_controls%rowtype;
  v_new public.site_feature_controls%rowtype;
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  if p_status not in ('on','off','coming_soon') then
    raise exception 'Invalid feature status.';
  end if;
  select * into v_old from public.site_feature_controls
    where feature_key=p_feature_key for update;
  if not found then raise exception 'Feature not found.'; end if;
  update public.site_feature_controls
    set status=p_status,
        label=coalesce(nullif(p_settings->>'label',''),label),
        description=coalesce(p_settings->>'description',description),
        settings=coalesce(p_settings,'{}'::jsonb) - 'label' - 'description',
        updated_by=auth.uid(),
        updated_at=now()
    where feature_key=p_feature_key
    returning * into v_new;
  insert into public.site_feature_control_audit
    (feature_key,old_status,new_status,old_settings,new_settings,changed_by,old_label,new_label,old_description,new_description)
  values
    (v_new.feature_key,v_old.status,v_new.status,v_old.settings,v_new.settings,auth.uid(),v_old.label,v_new.label,v_old.description,v_new.description);
  return jsonb_build_object('success',true,'feature_key',v_new.feature_key,
    'status',v_new.status,'updated_at',v_new.updated_at);
end;
$$;

create or replace function public.hwc_site_feature_state(p_feature_key text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with recursive ancestors as (
    select f.feature_key,f.parent_key,f.status,0 as depth
    from public.site_feature_controls f
    where f.feature_key=p_feature_key
    union all
    select p.feature_key,p.parent_key,p.status,a.depth+1
    from public.site_feature_controls p
    join ancestors a on a.parent_key=p.feature_key
  )
  select case
    when not exists (select 1 from ancestors) then 'off'
    else coalesce((select status from ancestors where status in ('off','coming_soon') order by depth desc limit 1),'on')
  end;
$$;

revoke all on function public.hwc_site_control_list() from public, anon;
revoke all on function public.hwc_site_control_set(text,text,jsonb) from public, anon;
revoke all on function public.hwc_site_feature_state(text) from public, anon;
grant execute on function public.hwc_site_control_list() to authenticated;
grant execute on function public.hwc_site_control_set(text,text,jsonb) to authenticated;
grant execute on function public.hwc_site_feature_state(text) to authenticated;
grant execute on function public.hwc_site_feature_state(text) to anon;


-- Server-side guards for member-initiated financial and reward actions.
-- Existing records and background settlement/credit jobs are intentionally untouched.
create or replace function public.hdc_send_hewad_v2(
  p_recipient_code text,
  p_amount numeric,
  p_request_id uuid,
  p_note text default null
)
returns uuid
language plpgsql
set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  if public.hwc_site_feature_state('dashboard.send_hdc') is distinct from 'on'
     or public.hwc_site_feature_state('site.wallet.send_hdc') is distinct from 'on' then
    raise exception 'Send Hewad is temporarily unavailable.' using errcode='55000';
  end if;
  return hewad_api.hdc_send_hewad_v2(p_recipient_code,p_amount,p_request_id,p_note);
end;
$function$;

create or replace function public.hwc_afn_deposit_request(p_amount numeric)
returns uuid
language plpgsql
set search_path = ''
as $function$
begin
  if public.hwc_site_feature_state('dashboard.deposit') is distinct from 'on'
     or public.hwc_site_feature_state('site.wallet.deposit.afn') is distinct from 'on' then
    raise exception 'AFN Deposit is temporarily unavailable.' using errcode='55000';
  end if;
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id=(select auth.uid()) and p.kyc_status='approved'
  ) then
    raise exception 'KYC verification must be approved before making a deposit.';
  end if;
  return private.hwc_afn_deposit_request(p_amount);
end;
$function$;

create or replace function public.hwc_afn_withdraw_request(p_amount numeric,p_account text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if public.hwc_site_feature_state('dashboard.withdraw') is distinct from 'on'
     or public.hwc_site_feature_state('site.wallet.withdraw.afn') is distinct from 'on' then
    raise exception 'AFN Withdraw is temporarily unavailable.' using errcode='55000';
  end if;
  return private.hwc_afn_withdraw_request(p_amount,p_account);
end;
$function$;

create or replace function public.hwc_create_withdrawal_request(
  p_asset text,
  p_amount numeric,
  p_withdrawal_method text,
  p_destination text,
  p_request_key uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_feature text;
begin
  v_feature := case upper(coalesce(p_asset,''))
    when 'AFN' then 'site.wallet.withdraw.afn'
    when 'HDC' then 'site.wallet.withdraw.hdc'
    else 'site.wallet.withdraw.usdt'
  end;
  if public.hwc_site_feature_state('dashboard.withdraw') is distinct from 'on'
     or public.hwc_site_feature_state(v_feature) is distinct from 'on' then
    raise exception 'Withdraw is temporarily unavailable.' using errcode='55000';
  end if;
  return private.hwc_create_withdrawal_request(p_asset,p_amount,p_withdrawal_method,p_destination,p_request_key);
end;
$function$;

create or replace function public.hwc_mining_click()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if public.hwc_site_feature_state('dashboard.mining') is distinct from 'on'
     or public.hwc_site_feature_state('site.mining.start') is distinct from 'on' then
    raise exception 'Mining is temporarily unavailable.' using errcode='55000';
  end if;
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id=(select auth.uid()) and p.kyc_status='approved'
  ) then
    raise exception 'KYC verification must be approved before using Mining.';
  end if;
  return private.hwc_mining_click();
end;
$function$;

create or replace function public.hwc_redeem_gift_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if public.hwc_site_feature_state('dashboard.gift') is distinct from 'on'
     or public.hwc_site_feature_state('site.gift.code') is distinct from 'on' then
    raise exception 'Gift Code is temporarily unavailable.' using errcode='55000';
  end if;
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id=(select auth.uid()) and p.kyc_status='approved'
  ) then
    raise exception 'KYC verification must be approved before redeeming a Gift Code.';
  end if;
  return private.hwc_redeem_gift_code(p_code);
end;
$function$;

create or replace function public.hwc_reserve_bsc_deposit_index(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_index bigint;
  v_address text;
  v_status text;
  v_account text;
begin
  if public.hwc_site_feature_state('dashboard.deposit') is distinct from 'on'
     or public.hwc_site_feature_state('site.wallet.deposit.usdt') is distinct from 'on' then
    raise exception 'USDT Deposit is temporarily unavailable.' using errcode='55000';
  end if;
  if p_user_id is null then raise exception 'User id required.'; end if;
  select kyc_status,account_status into v_status,v_account
  from public.profiles where id=p_user_id;
  if v_status is distinct from 'approved' or v_account is distinct from 'active' then
    raise exception 'Approved KYC and an active account are required.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
  select derivation_index,address into v_index,v_address
  from public.bsc_deposit_addresses where user_id=p_user_id;
  if not found then
    v_index:=nextval('private.bsc_deposit_derivation_index_seq'::regclass);
    insert into public.bsc_deposit_addresses(user_id,derivation_index) values(p_user_id,v_index);
    v_address:=null;
  end if;
  return jsonb_build_object('derivation_index',v_index,'deposit_address',v_address);
end;
$function$;


-- New staking positions are gated; existing positions, maturity and unlock flows remain intact.
create or replace function public.hwc_start_staking(p_plan_id uuid,p_amount numeric)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if public.hwc_site_feature_state('dashboard.staking') is distinct from 'on'
     or public.hwc_site_feature_state('site.staking.create') is distinct from 'on' then
    raise exception 'Creating a staking position is temporarily unavailable.' using errcode='55000';
  end if;
  return private.hwc_start_staking(p_plan_id,p_amount);
end;
$function$;


-- Gate AFN deposit submission without changing existing requests or history.
CREATE OR REPLACE FUNCTION public.hwc_afn_hdc_deposit_submit(p_request_id uuid, p_amount_afn numeric, p_transaction_id text, p_receipt_path text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_settings public.afn_wallet_settings%rowtype;
  v_rate numeric(20,8);
  v_amount numeric(18,2);
  v_fee numeric(18,2) := 0;
  v_net numeric(18,2);
  v_hdc numeric(28,8);
  v_tx text;
begin
  if public.hwc_site_feature_state('dashboard.deposit') is distinct from 'on'
     or public.hwc_site_feature_state('site.wallet.deposit.afn') is distinct from 'on' then
    raise exception 'AFN Deposit is temporarily unavailable.' using errcode='55000';
  end if;
  if v_user is null then raise exception 'Please sign in first.'; end if;
  if p_request_id is null then raise exception 'Invalid deposit request.'; end if;
  if p_amount_afn is null or p_amount_afn <= 0 or p_amount_afn > 1000000000 then
    raise exception 'Enter a valid AFN amount.';
  end if;
  v_amount := round(p_amount_afn,2);
  if v_amount <= 0 then raise exception 'Enter a valid AFN amount.'; end if;
  v_tx := nullif(left(trim(coalesce(p_transaction_id,'')),120),'');
  if p_transaction_id is not null and length(trim(p_transaction_id)) > 120 then
    raise exception 'Transaction ID is too long.';
  end if;
  if p_receipt_path is null
    or p_receipt_path !~ ('^' || v_user::text || '/' || p_request_id::text || '\.(jpg|jpeg|png|webp)$') then
    raise exception 'Upload a valid payment screenshot first.';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id='afn-hdc-deposit-proofs' and o.name=p_receipt_path
  ) then
    raise exception 'Payment screenshot was not uploaded.';
  end if;

  select * into v_profile from public.profiles where id=v_user;
  if not found or v_profile.kyc_status <> 'approved' or v_profile.account_status <> 'active' then
    raise exception 'An active account with approved KYC is required for AFN deposits.';
  end if;

  select * into v_settings from public.afn_wallet_settings where id=true;
  if not found or v_settings.usd_to_afn <= 0 or v_settings.hdc_to_usdt <= 0 then
    raise exception 'The HDC/AFN exchange rate is not configured.';
  end if;
  v_rate := round(v_settings.usd_to_afn * v_settings.hdc_to_usdt,8);
  v_net := round(v_amount - v_fee,2);
  v_hdc := round(v_net / v_rate,8);
  if v_hdc <= 0 then raise exception 'The calculated HDC amount is too small.'; end if;

  insert into public.afn_hdc_deposit_requests(
    id,user_id,amount_afn,fee_afn,net_amount_afn,hdc_rate_afn,hdc_amount,
    payment_method,recipient_number,transaction_id,receipt_path,status
  ) values (
    p_request_id,v_user,v_amount,v_fee,v_net,v_rate,v_hdc,
    'HesabPay','0766484932',v_tx,p_receipt_path,'pending'
  );

  insert into public.notifications(user_id,title,body,notification_type)
  values (
    v_user,
    'AFN deposit request submitted',
    'Your HesabPay payment receipt was submitted. Your HDC will be credited after administrator approval.',
    'deposit'
  );
  return jsonb_build_object(
    'success',true,
    'request_id',p_request_id,
    'amount_afn',v_amount,
    'fee_afn',v_fee,
    'net_amount_afn',v_net,
    'hdc_rate_afn',v_rate,
    'hdc_amount',v_hdc,
    'status','pending'
  );
end
$function$;



-- Respect Site Control for the Telegram daily-gift code generator.
CREATE OR REPLACE FUNCTION public.hwc_bot_get_daily_gift()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_code public.gift_codes%rowtype;
  v_amount numeric;
  v_code_text text;
begin
  if public.hwc_site_feature_state('dashboard.gift') is distinct from 'on'
     or public.hwc_site_feature_state('site.gift.daily') is distinct from 'on' then
    raise exception 'Daily Gift is temporarily unavailable.' using errcode='55000';
  end if;
  perform pg_advisory_xact_lock(hashtext('hewad-daily-gift-global'));
  select reward_amount into v_amount
  from public.daily_gift_settings where id=true;
  if v_amount is null then v_amount:=8; end if;

  select * into v_code
  from public.gift_codes
  where gift_type='daily' and active=true
    and starts_at <= now() and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if not found then
    loop
      v_code_text := 'HDC-' || upper(substr(encode(gen_random_bytes(8),'hex'),1,12));
      exit when not exists(select 1 from public.gift_codes where code=v_code_text);
    end loop;

    insert into public.gift_codes(code,asset,reward_amount,starts_at,expires_at,max_claims,active,created_by,gift_type)
    values(v_code_text,'HDC',v_amount,now(),now()+interval '24 hours',null,true,null,'daily')
    returning * into v_code;
  end if;

  return jsonb_build_object(
    'code',v_code.code,
    'date',(now() at time zone 'Asia/Kabul')::date,
    'expires_at',v_code.expires_at
  );
end
$function$



create or replace function public.hwc_site_feature_config(p_feature_key text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with recursive ancestors as (
    select f.feature_key,f.parent_key,f.status,f.settings,0 as depth
    from public.site_feature_controls f
    where f.feature_key=p_feature_key
    union all
    select p.feature_key,p.parent_key,p.status,p.settings,a.depth+1
    from public.site_feature_controls p
    join ancestors a on a.parent_key=p.feature_key
  ),
  effective as (
    select case
      when not exists (select 1 from ancestors) then 'off'
      when exists (select 1 from ancestors where status='off') then 'off'
      when exists (select 1 from ancestors where status='coming_soon') then 'coming_soon'
      else 'on'
    end as status
  )
  select jsonb_build_object(
    'feature_key',f.feature_key,
    'status',e.status,
    'label',f.label,
    'description',f.description,
    'icon',coalesce(f.settings->>'icon',''),
    'coming_soon_message',case when e.status='coming_soon' then
      coalesce((select a.settings->>'coming_soon_message' from ancestors a where a.status='coming_soon' order by a.depth limit 1),'This feature is coming soon.')
      else '' end
  )
  from public.site_feature_controls f cross join effective e
  where f.feature_key=p_feature_key;
$$;
revoke all on function public.hwc_site_feature_config(text) from public;
revoke all on function public.hwc_site_feature_config(text) from anon, authenticated;
grant execute on function public.hwc_site_feature_config(text) to anon, authenticated;


-- Owner-only audit history and non-destructive restoration of prior settings.
create or replace function public.hwc_site_control_history(p_feature_key text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',a.id,'feature_key',a.feature_key,'old_status',a.old_status,
      'new_status',a.new_status,'old_settings',a.old_settings,
      'new_settings',a.new_settings,'old_label',a.old_label,'new_label',a.new_label,
      'old_description',a.old_description,'new_description',a.new_description,
      'changed_at',a.changed_at
    ) order by a.changed_at desc,a.id desc)
    from public.site_feature_control_audit a
    where p_feature_key is null or a.feature_key=p_feature_key
  ),'[]'::jsonb);
end;
$$;

create or replace function public.hwc_site_control_restore(p_audit_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_audit public.site_feature_control_audit%rowtype;
  v_current public.site_feature_controls%rowtype;
  v_restored public.site_feature_controls%rowtype;
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  select * into v_audit from public.site_feature_control_audit where id=p_audit_id;
  if not found then raise exception 'History record not found.'; end if;
  select * into v_current from public.site_feature_controls where feature_key=v_audit.feature_key for update;
  if not found then raise exception 'Feature no longer exists.'; end if;
  update public.site_feature_controls
    set status=coalesce(v_audit.old_status,'on'),
        label=coalesce(v_audit.old_label,v_current.label),
        description=coalesce(v_audit.old_description,v_current.description),
        settings=coalesce(v_audit.old_settings,'{}'::jsonb),
        updated_by=auth.uid(),updated_at=now()
    where feature_key=v_audit.feature_key returning * into v_restored;
  insert into public.site_feature_control_audit
    (feature_key,old_status,new_status,old_settings,new_settings,changed_by,old_label,new_label,old_description,new_description)
  values
    (v_restored.feature_key,v_current.status,v_restored.status,v_current.settings,v_restored.settings,auth.uid(),
     v_current.label,v_restored.label,v_current.description,v_restored.description);
  return jsonb_build_object('success',true,'feature_key',v_restored.feature_key,
    'status',v_restored.status,'updated_at',v_restored.updated_at);
end;
$$;

revoke all on function public.hwc_site_control_history(text) from public, anon;
revoke all on function public.hwc_site_control_restore(bigint) from public, anon;
grant execute on function public.hwc_site_control_history(text) to authenticated;
grant execute on function public.hwc_site_control_restore(bigint) to authenticated;
