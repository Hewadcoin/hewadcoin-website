-- HEWAD COIN: automated USDT deposits on BNB Smart Chain (BEP20).
-- This migration is committed to a feature branch only; do not apply to production until reviewed.

create extension if not exists supabase_vault with schema vault;

-- Match the eight-decimal precision already used by wallet operations and transaction rows.
-- This is a precision expansion; existing balances are preserved.
alter table public.wallets alter column balance_usd type numeric(28,8)
  using balance_usd::numeric(28,8);

create table if not exists private.bsc_deposit_index_counter (
  singleton boolean primary key default true check (singleton),
  next_index bigint not null default 0 check (next_index >= 0)
);
insert into private.bsc_deposit_index_counter(singleton,next_index)
values (true,0) on conflict (singleton) do nothing;

create table if not exists private.bsc_deposit_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  derivation_index bigint not null unique check (derivation_index >= 0),
  address text not null unique check (address ~* '^0x[a-f0-9]{40}$'),
  chain_id integer not null default 56 check (chain_id = 56),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists bsc_deposit_addresses_active_idx
  on private.bsc_deposit_addresses(active) where active;

create table if not exists private.bsc_deposit_events (
  id uuid primary key default gen_random_uuid(),
  chain_id integer not null check (chain_id = 56),
  tx_hash text not null check (tx_hash ~* '^0x[a-f0-9]{64}$'),
  log_index integer not null check (log_index >= 0),
  block_number bigint not null check (block_number >= 0),
  block_hash text not null check (block_hash ~* '^0x[a-f0-9]{64}$'),
  from_address text not null check (from_address ~* '^0x[a-f0-9]{40}$'),
  to_address text not null check (to_address ~* '^0x[a-f0-9]{40}$'),
  token_contract text not null check (token_contract ~* '^0x[a-f0-9]{40}$'),
  user_id uuid not null references auth.users(id) on delete restrict,
  amount_raw numeric(78,0) not null check (amount_raw > 0),
  amount numeric(38,18) not null check (amount > 0),
  credited_amount numeric(28,8) not null default 0 check (credited_amount >= 0),
  dust_amount numeric(38,18) not null default 0 check (dust_amount >= 0),
  status text not null default 'credited' check (status in ('credited','pending_precision')),
  credited_at timestamptz not null default now(),
  unique (chain_id,tx_hash,log_index)
);
create index if not exists bsc_deposit_events_user_created_idx
  on private.bsc_deposit_events(user_id,credited_at desc);

create table if not exists private.bsc_deposit_scanner_state (
  singleton boolean primary key default true check (singleton),
  last_scanned_block bigint not null check (last_scanned_block >= 0),
  updated_at timestamptz not null default now()
);

alter table private.bsc_deposit_index_counter enable row level security;
alter table private.bsc_deposit_addresses enable row level security;
alter table private.bsc_deposit_events enable row level security;
alter table private.bsc_deposit_scanner_state enable row level security;
revoke all on private.bsc_deposit_index_counter,private.bsc_deposit_addresses,
  private.bsc_deposit_events,private.bsc_deposit_scanner_state from public,anon,authenticated;

create or replace function public.hwc_next_bsc_deposit_index()
returns bigint
language plpgsql security definer set search_path=''
as $$
declare v_index bigint;
begin
  update private.bsc_deposit_index_counter
     set next_index=next_index+1
   where singleton=true
   returning next_index-1 into v_index;
  if v_index is null then raise exception 'BSC deposit index allocator is unavailable.'; end if;
  return v_index;
end;
$$;

create or replace function public.hwc_store_bsc_deposit_address(
  p_user_id uuid,p_derivation_index bigint,p_address text
)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare r private.bsc_deposit_addresses%rowtype;
begin
  if p_user_id is null or p_derivation_index is null or p_derivation_index<0
     or p_address is null or p_address !~* '^0x[a-f0-9]{40}$' then
    raise exception 'Invalid BSC deposit address data.';
  end if;
  insert into private.bsc_deposit_addresses(user_id,derivation_index,address)
  values(p_user_id,p_derivation_index,lower(p_address))
  on conflict(user_id) do nothing;
  select * into r from private.bsc_deposit_addresses where user_id=p_user_id;
  if not found then raise exception 'Could not store BSC deposit address.'; end if;
  return jsonb_build_object('user_id',r.user_id,'derivation_index',r.derivation_index,
    'address',r.address,'chain_id',r.chain_id,'created_at',r.created_at);
end;
$$;

create or replace function public.hwc_get_bsc_deposit_address(p_user_id uuid)
returns jsonb
language sql security definer set search_path=''
as $$
  select jsonb_build_object('user_id',a.user_id,'derivation_index',a.derivation_index,
    'address',a.address,'chain_id',a.chain_id,'created_at',a.created_at)
  from private.bsc_deposit_addresses a
  where a.user_id=p_user_id and a.active=true
  limit 1;
$$;

create or replace function public.hwc_list_bsc_deposit_addresses()
returns table(user_id uuid,derivation_index bigint,address text)
language sql security definer set search_path=''
as $$
  select a.user_id,a.derivation_index,a.address
  from private.bsc_deposit_addresses a
  where a.active=true
  order by a.derivation_index;
$$;

create or replace function public.hwc_get_bsc_scanner_state()
returns bigint
language sql security definer set search_path=''
as $$
  select s.last_scanned_block from private.bsc_deposit_scanner_state s
  where s.singleton=true;
$$;

create or replace function public.hwc_init_bsc_scanner_state(p_block bigint)
returns bigint
language plpgsql security definer set search_path=''
as $$
declare v_block bigint;
begin
  if p_block is null or p_block<0 then raise exception 'Invalid scanner start block.'; end if;
  insert into private.bsc_deposit_scanner_state(singleton,last_scanned_block)
  values(true,p_block) on conflict(singleton) do nothing;
  select last_scanned_block into v_block
  from private.bsc_deposit_scanner_state where singleton=true;
  return v_block;
end;
$$;

create or replace function public.hwc_set_bsc_scanner_state(p_block bigint)
returns bigint
language plpgsql security definer set search_path=''
as $$
declare v_block bigint;
begin
  if p_block is null or p_block<0 then raise exception 'Invalid scanner block.'; end if;
  update private.bsc_deposit_scanner_state
     set last_scanned_block=greatest(last_scanned_block,p_block),updated_at=now()
   where singleton=true
   returning last_scanned_block into v_block;
  if v_block is null then raise exception 'BSC scanner state is not initialized.'; end if;
  return v_block;
end;
$$;

create or replace function public.hwc_credit_bsc_usdt_deposit(
  p_tx_hash text,p_log_index integer,p_block_number bigint,p_block_hash text,
  p_from_address text,p_to_address text,p_token_contract text,p_amount_raw numeric
)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  v_user_id uuid;
  v_event_id uuid;
  v_amount numeric(38,18);
  v_credit_amount numeric(28,8);
  v_dust numeric(38,18);
  v_reference text;
  v_contract constant text := '0x55d398326f99059ff775485246999027b3197955';
begin
  if p_tx_hash is null or p_tx_hash !~* '^0x[a-f0-9]{64}$'
     or p_block_hash is null or p_block_hash !~* '^0x[a-f0-9]{64}$'
     or p_log_index is null or p_log_index<0
     or p_block_number is null or p_block_number<0
     or p_from_address is null or p_from_address !~* '^0x[a-f0-9]{40}$'
     or p_to_address is null or p_to_address !~* '^0x[a-f0-9]{40}$'
     or lower(coalesce(p_token_contract,''))<>v_contract
     or p_amount_raw is null or p_amount_raw<=0 or p_amount_raw<>trunc(p_amount_raw) then
    raise exception 'Invalid BSC USDT transfer event.';
  end if;

  select a.user_id into v_user_id
  from private.bsc_deposit_addresses a
  where lower(a.address)=lower(p_to_address) and a.active=true
  limit 1;
  if v_user_id is null then
    return jsonb_build_object('credited',false,'reason','unknown_deposit_address');
  end if;

  v_amount := p_amount_raw / 1000000000000000000::numeric;
  v_credit_amount := trunc(v_amount,8);
  v_dust := v_amount-v_credit_amount;
  if v_amount<=0 then raise exception 'USDT transfer amount is invalid.'; end if;
  v_reference := 'bsc:56:'||lower(p_tx_hash)||':'||p_log_index::text;

  insert into private.bsc_deposit_events(
    chain_id,tx_hash,log_index,block_number,block_hash,from_address,to_address,
    token_contract,user_id,amount_raw,amount,credited_amount,dust_amount,status
  ) values (
    56,lower(p_tx_hash),p_log_index,p_block_number,lower(p_block_hash),
    lower(p_from_address),lower(p_to_address),v_contract,v_user_id,p_amount_raw,v_amount,
    v_credit_amount,v_dust,case when v_credit_amount>0 then 'credited' else 'pending_precision' end
  )
  on conflict(chain_id,tx_hash,log_index) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    return jsonb_build_object('credited',false,'reason','duplicate_event');
  end if;

  if v_credit_amount<=0 then
    insert into public.notifications(user_id,title,body,notification_type)
    values(v_user_id,'USDT deposit received - review required',
      'Your BNB Smart Chain USDT transfer was detected, but it is below the wallet minimum precision and has been held for review.',
      'deposit');
    return jsonb_build_object('credited',false,'reason','below_wallet_precision',
      'user_id',v_user_id,'amount',v_amount,'tx_hash',lower(p_tx_hash),'log_index',p_log_index);
  end if;

  insert into public.wallets(user_id) values(v_user_id)
  on conflict(user_id) do nothing;
  update public.wallets
     set balance_usd=balance_usd+v_credit_amount,updated_at=now()
   where user_id=v_user_id;

  insert into public.wallet_transactions(
    user_id,asset,amount,transaction_type,status,description,reference,created_by
  ) values (
    v_user_id,'USD',v_credit_amount,'deposit','completed',
    'Automatic USDT deposit on BNB Smart Chain',v_reference,null
  );

  insert into public.notifications(user_id,title,body,notification_type)
  values(
    v_user_id,'USDT deposit received',
    'Your BNB Smart Chain USDT deposit has been confirmed and added to your USD wallet.',
    'deposit'
  );

  return jsonb_build_object('credited',true,'user_id',v_user_id,'amount',v_amount,
    'credited_amount',v_credit_amount,'dust_amount',v_dust,
    'tx_hash',lower(p_tx_hash),'log_index',p_log_index);
end;
$$;

create or replace function public.hwc_get_bsc_worker_secret()
returns text
language sql security definer set search_path=''
as $$
  select d.decrypted_secret
  from vault.decrypted_secrets d
  where d.name='bsc_deposit_worker_secret'
  limit 1;
$$;

revoke all on function public.hwc_next_bsc_deposit_index() from public,anon,authenticated;
revoke all on function public.hwc_store_bsc_deposit_address(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.hwc_get_bsc_deposit_address(uuid) from public,anon,authenticated;
revoke all on function public.hwc_list_bsc_deposit_addresses() from public,anon,authenticated;
revoke all on function public.hwc_get_bsc_scanner_state() from public,anon,authenticated;
revoke all on function public.hwc_init_bsc_scanner_state(bigint) from public,anon,authenticated;
revoke all on function public.hwc_set_bsc_scanner_state(bigint) from public,anon,authenticated;
revoke all on function public.hwc_credit_bsc_usdt_deposit(text,integer,bigint,text,text,text,text,numeric) from public,anon,authenticated;
revoke all on function public.hwc_get_bsc_worker_secret() from public,anon,authenticated;

grant execute on function public.hwc_next_bsc_deposit_index() to service_role;
grant execute on function public.hwc_store_bsc_deposit_address(uuid,bigint,text) to service_role;
grant execute on function public.hwc_get_bsc_deposit_address(uuid) to service_role;
grant execute on function public.hwc_list_bsc_deposit_addresses() to service_role;
grant execute on function public.hwc_get_bsc_scanner_state() to service_role;
grant execute on function public.hwc_init_bsc_scanner_state(bigint) to service_role;
grant execute on function public.hwc_set_bsc_scanner_state(bigint) to service_role;
grant execute on function public.hwc_credit_bsc_usdt_deposit(text,integer,bigint,text,text,text,text,numeric) to service_role;
grant execute on function public.hwc_get_bsc_worker_secret() to service_role;

-- The scheduler signs each request with a Vault secret. The signature, not the
-- secret itself, is placed in pg_net's request queue.
do $$
begin
  if not exists(select 1 from vault.secrets where name='bsc_deposit_worker_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),
      'bsc_deposit_worker_secret','HMAC secret for the HEWAD BSC deposit scanner');
  end if;
  if not exists(select 1 from vault.secrets where name='hewad_supabase_project_url') then
    perform vault.create_secret('https://qjclffmzkqfgqbbawhaz.supabase.co',
      'hewad_supabase_project_url','HEWAD COIN Supabase project URL for scheduled worker calls');
  end if;
end;
$$;

select cron.schedule(
  'hewad-bsc-usdt-deposit-watcher',
  '* * * * *',
  $job$
    with s as (
      select d.decrypted_secret as secret
      from vault.decrypted_secrets d
      where d.name='bsc_deposit_worker_secret'
      limit 1
    ), t as (
      select floor(extract(epoch from clock_timestamp()))::bigint::text as ts
    )
    select net.http_post(
      url:=(select d.decrypted_secret from vault.decrypted_secrets d
            where d.name='hewad_supabase_project_url' limit 1)
           || '/functions/v1/bsc-usdt-deposit/scan',
      headers:=jsonb_build_object(
        'Content-Type','application/json',
        'x-hwc-timestamp',(select ts from t),
        'x-hwc-signature',encode(extensions.hmac(
          convert_to((select ts from t),'UTF8'),
          convert_to((select secret from s),'UTF8'),
          'sha256'
        ),'hex')
      ),
      body:=jsonb_build_object('task','scan'),
      timeout_milliseconds:=60000
    );
  $job$
);
