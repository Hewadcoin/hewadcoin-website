-- HEWAD COIN: durable, idempotent BSC USDT sweep queue.
-- This migration is intentionally staged on the feature branch only.
-- It does not sign, fund, or broadcast transactions.

create table if not exists public.bsc_usdt_sweep_jobs (
  id uuid primary key default gen_random_uuid(),
  deposit_event_id uuid not null unique references public.bsc_deposit_events(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  deposit_address text not null check (deposit_address ~ '^0x[a-fA-F0-9]{40}$'),
  amount numeric(28,8) not null check (amount >= 1),
  status text not null default 'pending'
    check (status in ('pending','leased','submitted','confirmed','retry','manual_review')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  lease_token uuid,
  lease_expires_at timestamptz,
  tx_hash text check (tx_hash is null or tx_hash ~ '^0x[a-fA-F0-9]{64}$'),
  gas_limit numeric(30,0),
  gas_price_wei numeric(30,0),
  nonce bigint,
  receipt_block bigint,
  last_error_code text,
  last_error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  confirmed_at timestamptz
);

create index if not exists bsc_usdt_sweep_jobs_ready_idx
  on public.bsc_usdt_sweep_jobs(status, next_attempt_at, created_at)
  where status in ('pending','retry');
create index if not exists bsc_usdt_sweep_jobs_lease_idx
  on public.bsc_usdt_sweep_jobs(lease_expires_at)
  where status='leased';

alter table public.bsc_usdt_sweep_jobs enable row level security;
revoke all on public.bsc_usdt_sweep_jobs from public, anon, authenticated;

-- Lease only pending/retry jobs. An expired lease is deliberately NOT
-- auto-reclaimed: a worker may have broadcast a transaction just before
-- crashing. That ambiguous case must be reconciled on-chain/manual-review
-- before another transaction can be signed, preventing duplicate sweeps.
create or replace function public.hwc_claim_bsc_usdt_sweep_job(p_lease_seconds integer default 180)
returns setof public.bsc_usdt_sweep_jobs
language plpgsql
security definer
set search_path=''
as $$
declare
  v_job_id uuid;
  v_lease uuid := gen_random_uuid();
begin
  if p_lease_seconds < 30 or p_lease_seconds > 900 then
    raise exception 'Invalid sweep lease duration.';
  end if;

  select id into v_job_id
  from public.bsc_usdt_sweep_jobs
  where status in ('pending','retry') and next_attempt_at <= now()
  order by created_at
  limit 1
  for update skip locked;

  if v_job_id is null then return; end if;

  return query
  update public.bsc_usdt_sweep_jobs
  set status='leased',
      lease_token=v_lease,
      lease_expires_at=now() + make_interval(secs => p_lease_seconds),
      attempts=attempts+1,
      updated_at=now()
  where id=v_job_id
  returning *;
end;
$$;

create or replace function public.hwc_record_bsc_usdt_sweep_submission(
  p_job_id uuid,
  p_lease_token uuid,
  p_tx_hash text,
  p_nonce bigint,
  p_gas_limit numeric,
  p_gas_price_wei numeric
)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare v_rows integer;
begin
  if p_tx_hash !~ '^0x[a-fA-F0-9]{64}$'
     or p_nonce < 0 or p_gas_limit <= 0 or p_gas_price_wei <= 0 then
    raise exception 'Invalid sweep transaction metadata.';
  end if;
  update public.bsc_usdt_sweep_jobs
  set status='submitted', tx_hash=lower(p_tx_hash), nonce=p_nonce,
      gas_limit=p_gas_limit, gas_price_wei=p_gas_price_wei,
      submitted_at=coalesce(submitted_at,now()),
      lease_token=null, lease_expires_at=null, updated_at=now(),
      last_error_code=null, last_error_message=null
  where id=p_job_id and status='leased' and lease_token=p_lease_token;
  get diagnostics v_rows=row_count;
  return v_rows=1;
end;
$$;

create or replace function public.hwc_finish_bsc_usdt_sweep_job(
  p_job_id uuid,
  p_tx_hash text,
  p_status text,
  p_receipt_block bigint default null,
  p_error_code text default null,
  p_error_message text default null,
  p_retry_seconds integer default 300
)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare v_rows integer;
begin
  if p_status not in ('confirmed','retry','manual_review') then
    raise exception 'Invalid terminal sweep state.';
  end if;
  if p_status='confirmed' and (
    p_tx_hash is null or p_tx_hash !~ '^0x[a-fA-F0-9]{64}
  if p_retry_seconds < 60 or p_retry_seconds > 86400 then
    raise exception 'Invalid retry delay.';
  end if;

  update public.bsc_usdt_sweep_jobs
  set status=p_status,
      tx_hash=coalesce(lower(p_tx_hash),tx_hash),
      receipt_block=coalesce(p_receipt_block,receipt_block),
      confirmed_at=case when p_status='confirmed' then now() else confirmed_at end,
      next_attempt_at=case when p_status='retry' then now()+make_interval(secs=>p_retry_seconds) else next_attempt_at end,
      lease_token=null, lease_expires_at=null,
      last_error_code=p_error_code,
      last_error_message=left(p_error_message,500),
      updated_at=now()
  where id=p_job_id and (
    (p_status='confirmed' and status='submitted'
      and lower(tx_hash)=lower(p_tx_hash)) or
    (p_status in ('retry','manual_review') and status in ('leased','submitted'))
  );
  get diagnostics v_rows=row_count;
  return v_rows=1;
end;
$$;

revoke all on function public.hwc_claim_bsc_usdt_sweep_job(integer) from public, anon, authenticated;
revoke all on function public.hwc_record_bsc_usdt_sweep_submission(uuid,uuid,text,bigint,numeric,numeric) from public, anon, authenticated;
revoke all on function public.hwc_finish_bsc_usdt_sweep_job(uuid,text,text,bigint,text,text,integer) from public, anon, authenticated;
grant execute on function public.hwc_claim_bsc_usdt_sweep_job(integer) to service_role;
grant execute on function public.hwc_record_bsc_usdt_sweep_submission(uuid,uuid,text,bigint,numeric,numeric) to service_role;
grant execute on function public.hwc_finish_bsc_usdt_sweep_job(uuid,text,text,bigint,text,text,integer) to service_role;

-- Queue jobs for existing and future credited events. Existing credits are
-- included once; unique deposit_event_id makes this safe to rerun.
insert into public.bsc_usdt_sweep_jobs(deposit_event_id,user_id,deposit_address,amount)
select id,user_id,to_address,amount
from public.bsc_deposit_events
where status='credited' and user_id is not null
on conflict (deposit_event_id) do nothing;

-- Replace credit RPC so queue creation and user wallet credit are atomic.
create or replace function public.hwc_credit_bsc_usdt_deposit(
 p_tx_hash text,p_log_index bigint,p_block_number bigint,p_from_address text,p_to_address text,
 p_amount numeric,p_confirmations integer,p_token_contract text
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_user uuid; v_event uuid; v_request uuid; v_amount numeric(28,8);
begin
 if lower(coalesce(p_token_contract,''))<>'0x55d398326f99059ff775485246999027b3197955'
  or p_confirmations<15 or p_amount is null or p_amount<=0
  or p_tx_hash !~ '^0x[a-fA-F0-9]{64}$'
  or p_to_address !~ '^0x[a-fA-F0-9]{40}$'
  or p_from_address !~ '^0x[a-fA-F0-9]{40}$'
  or p_log_index < 0 or p_block_number < 0 then
  raise exception 'Invalid or unconfirmed BSC USDT transfer.';
 end if;

 select user_id into v_user from public.bsc_deposit_addresses where address=lower(p_to_address);
 if v_user is null then raise exception 'Deposit address is not assigned.'; end if;
 v_amount:=round(p_amount,8);

 insert into public.bsc_deposit_events(
  chain_id,tx_hash,log_index,block_number,from_address,to_address,token_contract,
  amount,confirmations,user_id,status,credited_at
 ) values(
  56,lower(p_tx_hash),p_log_index,p_block_number,lower(p_from_address),lower(p_to_address),
  lower(p_token_contract),v_amount,p_confirmations,v_user,
  case when v_amount<1 then 'below_minimum' else 'credited' end,
  case when v_amount<1 then null else now() end
 ) on conflict(chain_id,tx_hash,log_index) do nothing returning id into v_event;

 if v_event is null then return jsonb_build_object('credited',false,'duplicate',true); end if;
 if v_amount<1 then return jsonb_build_object('credited',false,'below_minimum',true,'amount',v_amount); end if;

 insert into public.deposit_requests(
  user_id,asset,amount,payment_method,reference,status,network,deposit_address,
  chain_id,token_contract,log_index,block_number,confirmations,credited_at,reviewed_at
 ) values(
  v_user,'USD',v_amount,'USDT_BEP20',lower(p_tx_hash),'approved','BSC',lower(p_to_address),
  56,lower(p_token_contract),p_log_index,p_block_number,p_confirmations,now(),now()
 ) returning id into v_request;

 -- A durable sweep job is recorded in the same transaction as the credit.
 insert into public.bsc_usdt_sweep_jobs(deposit_event_id,user_id,deposit_address,amount)
 values(v_event,v_user,lower(p_to_address),v_amount)
 on conflict(deposit_event_id) do nothing;

 insert into public.wallets(user_id) values(v_user) on conflict(user_id) do nothing;
 update public.wallets set balance_usd=balance_usd+v_amount,updated_at=now() where user_id=v_user;
 insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
 values(v_user,'USD',v_amount,'deposit','completed',
  'Automatic BSC USDT deposit; 15+ block confirmations.',lower(p_tx_hash)||':'||p_log_index::text,null);
 update public.bsc_deposit_events set deposit_request_id=v_request where id=v_event;
 insert into public.notifications(user_id,title,body,notification_type)
 values(v_user,'USDT deposit confirmed',
  'Your BSC USDT deposit of '||v_amount::text||' USDT has been confirmed and credited to your HEWAD wallet.','deposit');
 return jsonb_build_object('credited',true,'deposit_request_id',v_request,'sweep_queued',true,'amount',v_amount);
end; $$;

revoke all on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) from public,anon,authenticated;
grant execute on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) to service_role;

    or p_receipt_block is null or p_receipt_block <= 0
  ) then
    raise exception 'Confirmed sweep requires a transaction hash and receipt block.';
  end if;
  if p_retry_seconds < 60 or p_retry_seconds > 86400 then
    raise exception 'Invalid retry delay.';
  end if;

  update public.bsc_usdt_sweep_jobs
  set status=p_status,
      tx_hash=coalesce(lower(p_tx_hash),tx_hash),
      receipt_block=coalesce(p_receipt_block,receipt_block),
      confirmed_at=case when p_status='confirmed' then now() else confirmed_at end,
      next_attempt_at=case when p_status='retry' then now()+make_interval(secs=>p_retry_seconds) else next_attempt_at end,
      lease_token=null, lease_expires_at=null,
      last_error_code=p_error_code,
      last_error_message=left(p_error_message,500),
      updated_at=now()
  where id=p_job_id and (
    (p_status='confirmed' and status='submitted') or
    (p_status in ('retry','manual_review') and status in ('leased','submitted'))
  );
  get diagnostics v_rows=row_count;
  return v_rows=1;
end;
$$;

revoke all on function public.hwc_claim_bsc_usdt_sweep_job(integer) from public, anon, authenticated;
revoke all on function public.hwc_record_bsc_usdt_sweep_submission(uuid,uuid,text,bigint,numeric,numeric) from public, anon, authenticated;
revoke all on function public.hwc_finish_bsc_usdt_sweep_job(uuid,text,text,bigint,text,text,integer) from public, anon, authenticated;
grant execute on function public.hwc_claim_bsc_usdt_sweep_job(integer) to service_role;
grant execute on function public.hwc_record_bsc_usdt_sweep_submission(uuid,uuid,text,bigint,numeric,numeric) to service_role;
grant execute on function public.hwc_finish_bsc_usdt_sweep_job(uuid,text,text,bigint,text,text,integer) to service_role;

-- Queue jobs for existing and future credited events. Existing credits are
-- included once; unique deposit_event_id makes this safe to rerun.
insert into public.bsc_usdt_sweep_jobs(deposit_event_id,user_id,deposit_address,amount)
select id,user_id,to_address,amount
from public.bsc_deposit_events
where status='credited' and user_id is not null
on conflict (deposit_event_id) do nothing;

-- Replace credit RPC so queue creation and user wallet credit are atomic.
create or replace function public.hwc_credit_bsc_usdt_deposit(
 p_tx_hash text,p_log_index bigint,p_block_number bigint,p_from_address text,p_to_address text,
 p_amount numeric,p_confirmations integer,p_token_contract text
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_user uuid; v_event uuid; v_request uuid; v_amount numeric(28,8);
begin
 if lower(coalesce(p_token_contract,''))<>'0x55d398326f99059ff775485246999027b3197955'
  or p_confirmations<15 or p_amount is null or p_amount<=0
  or p_tx_hash !~ '^0x[a-fA-F0-9]{64}$'
  or p_to_address !~ '^0x[a-fA-F0-9]{40}$'
  or p_from_address !~ '^0x[a-fA-F0-9]{40}$'
  or p_log_index < 0 or p_block_number < 0 then
  raise exception 'Invalid or unconfirmed BSC USDT transfer.';
 end if;

 select user_id into v_user from public.bsc_deposit_addresses where address=lower(p_to_address);
 if v_user is null then raise exception 'Deposit address is not assigned.'; end if;
 v_amount:=round(p_amount,8);

 insert into public.bsc_deposit_events(
  chain_id,tx_hash,log_index,block_number,from_address,to_address,token_contract,
  amount,confirmations,user_id,status,credited_at
 ) values(
  56,lower(p_tx_hash),p_log_index,p_block_number,lower(p_from_address),lower(p_to_address),
  lower(p_token_contract),v_amount,p_confirmations,v_user,
  case when v_amount<1 then 'below_minimum' else 'credited' end,
  case when v_amount<1 then null else now() end
 ) on conflict(chain_id,tx_hash,log_index) do nothing returning id into v_event;

 if v_event is null then return jsonb_build_object('credited',false,'duplicate',true); end if;
 if v_amount<1 then return jsonb_build_object('credited',false,'below_minimum',true,'amount',v_amount); end if;

 insert into public.deposit_requests(
  user_id,asset,amount,payment_method,reference,status,network,deposit_address,
  chain_id,token_contract,log_index,block_number,confirmations,credited_at,reviewed_at
 ) values(
  v_user,'USD',v_amount,'USDT_BEP20',lower(p_tx_hash),'approved','BSC',lower(p_to_address),
  56,lower(p_token_contract),p_log_index,p_block_number,p_confirmations,now(),now()
 ) returning id into v_request;

 -- A durable sweep job is recorded in the same transaction as the credit.
 insert into public.bsc_usdt_sweep_jobs(deposit_event_id,user_id,deposit_address,amount)
 values(v_event,v_user,lower(p_to_address),v_amount)
 on conflict(deposit_event_id) do nothing;

 insert into public.wallets(user_id) values(v_user) on conflict(user_id) do nothing;
 update public.wallets set balance_usd=balance_usd+v_amount,updated_at=now() where user_id=v_user;
 insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
 values(v_user,'USD',v_amount,'deposit','completed',
  'Automatic BSC USDT deposit; 15+ block confirmations.',lower(p_tx_hash)||':'||p_log_index::text,null);
 update public.bsc_deposit_events set deposit_request_id=v_request where id=v_event;
 insert into public.notifications(user_id,title,body,notification_type)
 values(v_user,'USDT deposit confirmed',
  'Your BSC USDT deposit of '||v_amount::text||' USDT has been confirmed and credited to your HEWAD wallet.','deposit');
 return jsonb_build_object('credited',true,'deposit_request_id',v_request,'sweep_queued',true,'amount',v_amount);
end; $$;

revoke all on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) from public,anon,authenticated;
grant execute on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) to service_role;
