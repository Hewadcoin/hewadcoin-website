-- HEWAD COIN: queue confirmed BSC USDT deposits for secure treasury sweeping.
-- The destination is the owner's public BSC address. Private signing material is NOT stored here.

create table if not exists public.bsc_deposit_sweep_jobs (
  id uuid primary key default gen_random_uuid(),
  deposit_event_id uuid not null unique references public.bsc_deposit_events(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  from_address text not null check (from_address ~ '^0x[a-fA-F0-9]{40}$'),
  to_address text not null check (to_address ~ '^0x[a-fA-F0-9]{40}$'),
  token_contract text not null check (lower(token_contract)='0x55d398326f99059ff775485246999027b3197955'),
  amount numeric(28,8) not null check (amount >= 1),
  status text not null default 'pending'
    check (status in ('pending','gas_funding','submitted','confirmed','failed','manual_review')),
  attempts integer not null default 0 check (attempts >= 0),
  gas_funding_tx_hash text,
  sweep_tx_hash text,
  last_error text,
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  submitted_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bsc_sweep_jobs_ready_idx
  on public.bsc_deposit_sweep_jobs(next_attempt_at,created_at)
  where status in ('pending','failed','gas_funding');

alter table public.bsc_deposit_sweep_jobs enable row level security;
revoke all on public.bsc_deposit_sweep_jobs from anon, authenticated, public;

-- Keep the supplied treasury destination in Vault, not in frontend code.
do $$
declare
  v_existing text;
  v_address constant text := '0x8e635320b39f939e26d9e559ebf024e5d40d4888';
begin
  select decrypted_secret into v_existing
  from vault.decrypted_secrets
  where name='bsc_treasury_address'
  limit 1;

  if v_existing is null then
    perform vault.create_secret(v_address,'bsc_treasury_address',
      'Public BSC treasury destination for HEWAD USDT deposit sweeps');
  elsif lower(v_existing) <> lower(v_address) then
    raise exception 'A different bsc_treasury_address is already configured; refusing to overwrite it.';
  end if;
end;
$$;

create or replace function public.hwc_claim_bsc_sweep_jobs(p_limit integer default 10)
returns setof public.bsc_deposit_sweep_jobs
language plpgsql
security definer
set search_path=''
as $$
begin
  if coalesce(p_limit,0)<1 or p_limit>50 then
    raise exception 'Claim limit must be between 1 and 50.';
  end if;

  return query
  with picked as (
    select id
    from public.bsc_deposit_sweep_jobs
    where status in ('pending','failed','gas_funding')
      and next_attempt_at <= now()
      and (locked_at is null or locked_at < now()-interval '10 minutes')
    order by created_at
    for update skip locked
    limit p_limit
  )
  update public.bsc_deposit_sweep_jobs j
  set status=case when j.status='failed' then 'pending' else j.status end,
      locked_at=now(),
      attempts=j.attempts+1,
      updated_at=now()
  from picked
  where j.id=picked.id
  returning j.*;
end;
$$;

revoke all on function public.hwc_claim_bsc_sweep_jobs(integer) from public,anon,authenticated;
grant execute on function public.hwc_claim_bsc_sweep_jobs(integer) to service_role;

-- Credit remains atomic and idempotent. A sweep job is queued in the same transaction
-- as the wallet credit, so a confirmed deposit cannot be credited without being queued.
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
  v_treasury text;
begin
  if lower(coalesce(p_token_contract,''))<>'0x55d398326f99059ff775485246999027b3197955'
     or p_confirmations<15 or p_amount is null or p_amount<=0
     or p_tx_hash !~ '^0x[a-fA-F0-9]{64}$'
     or p_to_address !~ '^0x[a-fA-F0-9]{40}$'
     or p_from_address !~ '^0x[a-fA-F0-9]{40}$'
     or p_log_index<0 or p_block_number<1 then
    raise exception 'Invalid or unconfirmed BSC USDT transfer.';
  end if;

  select user_id into v_user
  from public.bsc_deposit_addresses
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

  select decrypted_secret into v_treasury
  from vault.decrypted_secrets
  where name='bsc_treasury_address'
  limit 1;
  if v_treasury is null or v_treasury !~ '^0x[a-fA-F0-9]{40}$' then
    raise exception 'BSC treasury destination is not configured.';
  end if;

  insert into public.deposit_requests(
    user_id,asset,amount,payment_method,reference,status,network,deposit_address,
    chain_id,token_contract,log_index,block_number,confirmations,credited_at,reviewed_at
  ) values(
    v_user,'USD',v_amount,'USDT_BEP20',lower(p_tx_hash),'approved','BSC',
    lower(p_to_address),56,lower(p_token_contract),p_log_index,p_block_number,
    p_confirmations,now(),now()
  ) returning id into v_request;

  insert into public.wallets(user_id)
  values(v_user) on conflict(user_id) do nothing;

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

  insert into public.bsc_deposit_sweep_jobs(
    deposit_event_id,user_id,from_address,to_address,token_contract,amount
  ) values(
    v_event,v_user,lower(p_to_address),lower(v_treasury),lower(p_token_contract),v_amount
  );

  insert into public.notifications(user_id,title,body,notification_type)
  values(
    v_user,'USDT deposit confirmed',
    'Your BSC USDT deposit of '||v_amount::text||' USDT has been confirmed and credited to your HEWAD wallet.',
    'deposit'
  );

  return jsonb_build_object(
    'credited',true,
    'sweep_queued',true,
    'deposit_request_id',v_request,
    'amount',v_amount
  );
end;
$$;

revoke all on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text)
  from public,anon,authenticated;
grant execute on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text)
  to service_role;
