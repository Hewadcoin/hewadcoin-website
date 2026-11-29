-- HEWAD COIN: automated per-user USDT deposits on BSC (chain 56).
-- Existing shared deposit addresses are retained for historical records only.
-- New deposits receive a unique BIP32-derived address from BSC_DEPOSIT_XPUB.

alter table public.wallets
  alter column balance_usd type numeric(20,8) using balance_usd::numeric(20,8);

alter table public.deposit_requests
  alter column amount type numeric(20,8) using amount::numeric(20,8),
  add column if not exists chain_id integer,
  add column if not exists token_contract text,
  add column if not exists log_index bigint,
  add column if not exists block_number bigint,
  add column if not exists confirmations integer not null default 0,
  add column if not exists credited_at timestamptz;

alter table public.deposit_requests
  drop constraint if exists deposit_requests_usdt_bep20_only;
alter table public.deposit_requests
  add constraint deposit_requests_usdt_bep20_only
  check (asset='USD' and payment_method='USDT_BEP20' and network='BSC');

create unique index if not exists deposit_requests_bsc_event_uidx
  on public.deposit_requests(network, reference, log_index)
  where network='BSC' and reference is not null and log_index is not null;

create sequence if not exists private.bsc_deposit_derivation_index_seq
  as bigint minvalue 0 start with 0;

create table if not exists public.bsc_deposit_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  derivation_index bigint not null unique check (derivation_index between 0 and 2147483647),
  address text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bsc_deposit_address_format check (address is null or address ~ '^0x[a-fA-F0-9]{40}$')
);
alter table public.bsc_deposit_addresses enable row level security;
revoke all on public.bsc_deposit_addresses from anon, authenticated;

create table if not exists public.bsc_deposit_events (
  id uuid primary key default gen_random_uuid(),
  chain_id integer not null check (chain_id=56),
  tx_hash text not null check (tx_hash ~ '^0x[a-fA-F0-9]{64}$'),
  log_index bigint not null check (log_index>=0),
  block_number bigint not null,
  from_address text not null,
  to_address text not null,
  token_contract text not null,
  amount numeric(28,8) not null check (amount>0),
  confirmations integer not null default 0,
  user_id uuid references auth.users(id) on delete set null,
  deposit_request_id uuid references public.deposit_requests(id) on delete set null,
  status text not null check (status in ('credited','below_minimum')),
  created_at timestamptz not null default now(),
  credited_at timestamptz,
  unique(chain_id,tx_hash,log_index)
);
create index if not exists bsc_deposit_events_user_created_idx
  on public.bsc_deposit_events(user_id,created_at desc);
alter table public.bsc_deposit_events enable row level security;
revoke all on public.bsc_deposit_events from anon, authenticated;

create table if not exists public.bsc_deposit_scanner_state (
  id boolean primary key default true check (id),
  last_scanned_block bigint not null default 0 check (last_scanned_block>=0),
  updated_at timestamptz not null default now()
);
insert into public.bsc_deposit_scanner_state(id,last_scanned_block)
values(true,0) on conflict(id) do nothing;
alter table public.bsc_deposit_scanner_state enable row level security;
revoke all on public.bsc_deposit_scanner_state from anon, authenticated;

create or replace function public.hwc_reserve_bsc_deposit_index(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_index bigint;
  v_address text;
  v_status text;
  v_account text;
begin
  if current_setting('request.jwt.claim.role',true) is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode='42501';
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
    insert into public.bsc_deposit_addresses(user_id,derivation_index)
    values(p_user_id,v_index);
    v_address:=null;
  end if;
  return jsonb_build_object('derivation_index',v_index,'deposit_address',v_address);
end;
$$;

create or replace function public.hwc_save_bsc_deposit_address(
  p_user_id uuid,p_derivation_index bigint,p_address text
)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare v_rows integer;
begin
  if current_setting('request.jwt.claim.role',true) is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode='42501';
  end if;
  if p_address !~ '^0x[a-fA-F0-9]{40}$' then raise exception 'Invalid EVM address.'; end if;
  update public.bsc_deposit_addresses
  set address=lower(p_address),updated_at=now()
  where user_id=p_user_id and derivation_index=p_derivation_index
    and (address is null or address=lower(p_address));
  get diagnostics v_rows=row_count;
  if v_rows=0 and not exists(
    select 1 from public.bsc_deposit_addresses
    where user_id=p_user_id and derivation_index=p_derivation_index and address=lower(p_address)
  ) then raise exception 'Deposit address reservation mismatch.'; end if;
  return true;
end;
$$;

create or replace function public.hwc_get_bsc_scan_cursor()
returns bigint
language plpgsql
security definer
set search_path=''
as $$
declare v_block bigint;
begin
  if current_setting('request.jwt.claim.role',true) is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode='42501';
  end if;
  select last_scanned_block into v_block from public.bsc_deposit_scanner_state where id=true;
  return coalesce(v_block,0);
end;
$$;

create or replace function public.hwc_set_bsc_scan_cursor(p_block bigint)
returns bigint
language plpgsql
security definer
set search_path=''
as $$
declare v_block bigint;
begin
  if current_setting('request.jwt.claim.role',true) is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode='42501';
  end if;
  update public.bsc_deposit_scanner_state
  set last_scanned_block=greatest(last_scanned_block,p_block),updated_at=now()
  where id=true returning last_scanned_block into v_block;
  return v_block;
end;
$$;

create or replace function public.hwc_credit_bsc_usdt_deposit(
  p_tx_hash text,
  p_log_index bigint,
  p_block_number bigint,
  p_from_address text,
  p_to_address text,
  p_amount numeric,
  p_confirmations integer,
  p_token_contract text
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_user uuid;
  v_event uuid;
  v_request uuid;
  v_amount numeric(28,8);
begin
  if current_setting('request.jwt.claim.role',true) is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode='42501';
  end if;
  if lower(coalesce(p_token_contract,''))<>'0x55d398326f99059ff775485246999027b3197955'
     or p_confirmations<15 or p_amount is null or p_amount<=0
     or p_tx_hash !~ '^0x[a-fA-F0-9]{64}$'
     or p_to_address !~ '^0x[a-fA-F0-9]{40}$' then
    raise exception 'Invalid or unconfirmed BSC USDT transfer.';
  end if;
  select user_id into v_user from public.bsc_deposit_addresses
  where address=lower(p_to_address);
  if v_user is null then raise exception 'Deposit address is not assigned.'; end if;
  v_amount:=round(p_amount,8);
  insert into public.bsc_deposit_events(
    chain_id,tx_hash,log_index,block_number,from_address,to_address,
    token_contract,amount,confirmations,user_id,status,credited_at
  ) values(
    56,lower(p_tx_hash),p_log_index,p_block_number,lower(p_from_address),
    lower(p_to_address),lower(p_token_contract),v_amount,p_confirmations,v_user,
    case when v_amount<1 then 'below_minimum' else 'credited' end,
    case when v_amount<1 then null else now() end
  )
  on conflict(chain_id,tx_hash,log_index) do nothing
  returning id into v_event;
  if v_event is null then
    return jsonb_build_object('credited',false,'duplicate',true);
  end if;
  if v_amount<1 then
    return jsonb_build_object('credited',false,'below_minimum',true,'amount',v_amount);
  end if;

  insert into public.deposit_requests(
    user_id,asset,amount,payment_method,reference,status,network,deposit_address,
    chain_id,token_contract,log_index,block_number,confirmations,credited_at,reviewed_at
  ) values(
    v_user,'USD',v_amount,'USDT_BEP20',lower(p_tx_hash),'approved','BSC',
    lower(p_to_address),56,lower(p_token_contract),p_log_index,p_block_number,
    p_confirmations,now(),now()
  ) returning id into v_request;

  insert into public.wallets(user_id) values(v_user) on conflict(user_id) do nothing;
  update public.wallets
  set balance_usd=balance_usd+v_amount,updated_at=now()
  where user_id=v_user;

  insert into public.wallet_transactions(
    user_id,asset,amount,transaction_type,status,description,reference,created_by
  ) values(
    v_user,'USD',v_amount,'deposit','completed',
    'Automatic BSC USDT deposit; 15+ block confirmations.',
    lower(p_tx_hash)||':'||p_log_index::text,null
  );

  update public.bsc_deposit_events
  set deposit_request_id=v_request
  where id=v_event;

  insert into public.notifications(user_id,title,body,notification_type)
  values(
    v_user,'USDT deposit confirmed',
    'Your BSC USDT deposit of '||v_amount::text||' USDT has been confirmed and credited to your HEWAD wallet.',
    'deposit'
  );
  return jsonb_build_object('credited',true,'deposit_request_id',v_request,'amount',v_amount);
end;
$$;

create or replace function public.hwc_validate_bsc_watcher_secret(p_candidate text)
returns boolean
language sql
security definer
set search_path=''
as $$
  select current_setting('request.jwt.claim.role',true)='service_role'
     and p_candidate is not null
     and exists(
       select 1 from vault.decrypted_secrets
       where name='bsc_deposit_watcher_secret' and decrypted_secret=p_candidate
     );
$$;

revoke all on function public.hwc_reserve_bsc_deposit_index(uuid) from public,anon,authenticated;
revoke all on function public.hwc_save_bsc_deposit_address(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.hwc_get_bsc_scan_cursor() from public,anon,authenticated;
revoke all on function public.hwc_set_bsc_scan_cursor(bigint) from public,anon,authenticated;
revoke all on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) from public,anon,authenticated;
revoke all on function public.hwc_validate_bsc_watcher_secret(text) from public,anon,authenticated;
grant execute on function public.hwc_reserve_bsc_deposit_index(uuid) to service_role;
grant execute on function public.hwc_save_bsc_deposit_address(uuid,bigint,text) to service_role;
grant execute on function public.hwc_get_bsc_scan_cursor() to service_role;
grant execute on function public.hwc_set_bsc_scan_cursor(bigint) to service_role;
grant execute on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) to service_role;
grant execute on function public.hwc_validate_bsc_watcher_secret(text) to service_role;

do $$
begin
  if not exists(select 1 from vault.decrypted_secrets where name='bsc_deposit_watcher_secret') then
    perform vault.create_secret(encode(gen_random_bytes(32),'hex'),'bsc_deposit_watcher_secret',
      'Authentication secret for the HEWAD BSC USDT deposit watcher');
  end if;
end;
$$;

do $$
declare v_job bigint;
begin
  for v_job in select jobid from cron.job where jobname='hewad-bsc-usdt-deposit-watcher'
  loop
    perform cron.unschedule(v_job);
  end loop;
  perform cron.schedule(
    'hewad-bsc-usdt-deposit-watcher',
    '* * * * *',
    $job$
      select net.http_post(
        url:='https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-bsc-deposit-watcher',
        headers:=jsonb_build_object(
          'Content-Type','application/json',
          'x-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='bsc_deposit_watcher_secret')
        ),
        body:='{}'::jsonb
      );
    $job$
  );
end;
$$;
