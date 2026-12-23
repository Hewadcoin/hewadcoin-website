begin;

create table if not exists private.telegram_transaction_notification_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null unique,
  event_type text not null check (event_type in (
    'deposit_pending','deposit_completed','deposit_rejected',
    'withdrawal_requested','withdrawal_completed','withdrawal_rejected',
    'transfer_sent','transfer_received','convert_completed'
  )),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','processing','sent','failed','uncertain','skipped')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  telegram_message_id bigint,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists telegram_transaction_outbox_pending_idx
  on private.telegram_transaction_notification_outbox (next_attempt_at, created_at)
  where status = 'pending';

alter table private.telegram_transaction_notification_outbox enable row level security;
revoke all on table private.telegram_transaction_notification_outbox from public, anon, authenticated;

create or replace function private.hwc_enqueue_telegram_transaction_notification(
  p_user_id uuid,
  p_event_key text,
  p_event_type text,
  p_payload jsonb
) returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
  v_secret text;
begin
  if p_user_id is null or nullif(trim(p_event_key),'') is null then return; end if;

  insert into private.telegram_transaction_notification_outbox(user_id,event_key,event_type,payload)
  values(p_user_id,p_event_key,p_event_type,coalesce(p_payload,'{}'::jsonb))
  on conflict(event_key) do nothing
  returning id into v_id;

  if v_id is null then return; end if;

  begin
    select decrypted_secret into v_secret
      from vault.decrypted_secrets
     where name='admin_bot_notification_secret'
     limit 1;

    if v_secret is null then
      raise warning 'Telegram transaction notification secret is unavailable; event remains queued.';
      return;
    end if;

    perform net.http_post(
      url := 'https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-user-transaction-notify',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'x-admin-notify-secret',v_secret
      ),
      body := jsonb_build_object('mode','drain'),
      timeout_milliseconds := 10000
    );
  exception when others then
    raise warning 'Telegram transaction notification dispatch failed; event remains queued: %', sqlerrm;
  end;
end;
$function$;

create or replace function private.hwc_enqueue_telegram_deposit_event()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.user_id is null then return new; end if;

  if new.status='pending_sweep' then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'deposit:'||new.id::text||':pending',
      'deposit_pending',
      jsonb_build_object(
        'amount',new.amount,
        'coin','USDT',
        'network','BSC (BEP20)',
        'txid',new.tx_hash,
        'status','Pending',
        'created_at',new.created_at
      )
    );
  elsif new.status='below_minimum' then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'deposit:'||new.id::text||':rejected',
      'deposit_rejected',
      jsonb_build_object(
        'amount',new.amount,
        'coin','USDT',
        'network','BSC (BEP20)',
        'txid',new.tx_hash,
        'reason','Deposit amount is below the 1 USDT minimum.',
        'status','Rejected',
        'created_at',new.created_at
      )
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_deposit_event_notify on public.bsc_deposit_events;
create trigger hwc_telegram_deposit_event_notify
after insert on public.bsc_deposit_events
for each row execute function private.hwc_enqueue_telegram_deposit_event();

create or replace function private.hwc_enqueue_telegram_deposit_request_rejection()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if tg_op='INSERT' then
    if new.status='rejected' then
      perform private.hwc_enqueue_telegram_transaction_notification(
        new.user_id,
        'deposit-request:'||new.id::text||':rejected',
        'deposit_rejected',
        jsonb_build_object(
          'amount',new.amount,
          'coin',case when new.asset='USD' then 'USDT' else new.asset end,
          'network',coalesce(new.network,'—'),
          'txid',new.reference,
          'reason',new.admin_note,
          'status','Rejected',
          'created_at',coalesce(new.reviewed_at,new.created_at)
        )
      );
    end if;
  elsif old.status is distinct from new.status and new.status='rejected' then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'deposit-request:'||new.id::text||':rejected',
      'deposit_rejected',
      jsonb_build_object(
        'amount',new.amount,
        'coin',case when new.asset='USD' then 'USDT' else new.asset end,
        'network',coalesce(new.network,'—'),
        'txid',new.reference,
        'reason',new.admin_note,
        'status','Rejected',
        'created_at',coalesce(new.reviewed_at,new.created_at)
      )
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_deposit_rejection_notify on public.deposit_requests;
create trigger hwc_telegram_deposit_rejection_notify
after insert or update of status on public.deposit_requests
for each row execute function private.hwc_enqueue_telegram_deposit_request_rejection();

create or replace function private.hwc_enqueue_telegram_withdrawal_event()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_balance numeric := 0;
  v_previous numeric := 0;
  v_new numeric := 0;
  v_request_payload jsonb;
  v_event_time timestamptz;
begin
  if tg_op='INSERT' then
    if new.status <> 'pending' then return new; end if;

    select case new.asset
      when 'USD' then balance_usd
      when 'HDC' then balance_hwc
      when 'AFN' then balance_afn
      else 0 end
      into v_balance
      from public.wallets where user_id=new.user_id;

    v_new:=coalesce(v_balance,0);
    v_previous:=case when new.balance_debited_at is not null then v_new+new.amount else v_new end;

    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'withdrawal:'||new.id::text||':requested',
      'withdrawal_requested',
      jsonb_build_object(
        'amount',new.amount,
        'coin',case when new.asset='USD' then 'USDT' else new.asset end,
        'network',coalesce(new.network,new.withdrawal_method),
        'previous_balance',v_previous,
        'new_balance',v_new,
        'created_at',new.created_at
      )
    );
    return new;
  end if;

  if old.status is not distinct from new.status then return new; end if;

  if new.status='completed' then
    select payload into v_request_payload
      from private.telegram_transaction_notification_outbox
     where event_key='withdrawal:'||new.id::text||':requested'
     limit 1;

    if v_request_payload is not null then
      v_previous:=coalesce((v_request_payload->>'previous_balance')::numeric,0);
      v_new:=coalesce((v_request_payload->>'new_balance')::numeric,0);
    else
      select case new.asset
        when 'USD' then balance_usd
        when 'HDC' then balance_hwc
        when 'AFN' then balance_afn
        else 0 end
        into v_balance
        from public.wallets where user_id=new.user_id;
      v_new:=coalesce(v_balance,0);
      v_previous:=case when new.balance_debited_at is not null then v_new+new.amount else v_new end;
    end if;

    v_event_time:=coalesce(new.completed_at,now());
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'withdrawal:'||new.id::text||':completed',
      'withdrawal_completed',
      jsonb_build_object(
        'amount',new.amount,
        'coin',case when new.asset='USD' then 'USDT' else new.asset end,
        'network',coalesce(new.network,new.withdrawal_method),
        'wallet_address',new.destination,
        'fee',coalesce(new.fee_amount,0),
        'previous_balance',v_previous,
        'new_balance',v_new,
        'status','Completed',
        'created_at',v_event_time
      )
    );
  elsif new.status='rejected' then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'withdrawal:'||new.id::text||':rejected',
      'withdrawal_rejected',
      jsonb_build_object(
        'amount',new.amount,
        'coin',case when new.asset='USD' then 'USDT' else new.asset end,
        'network',coalesce(new.network,new.withdrawal_method),
        'reason',new.admin_note,
        'status','Rejected',
        'created_at',coalesce(new.rejected_at,new.reviewed_at,now())
      )
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_withdrawal_notify on public.withdrawal_requests;
create trigger hwc_telegram_withdrawal_notify
after insert or update of status on public.withdrawal_requests
for each row execute function private.hwc_enqueue_telegram_withdrawal_event();

create or replace function private.hwc_enqueue_telegram_wallet_transaction()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_sender uuid;
  v_recipient uuid;
  v_gross numeric;
  v_net numeric;
  v_fee numeric;
  v_sender_balance numeric;
  v_recipient_balance numeric;
  v_base text;
  v_quote text;
  v_net_input numeric;
  v_convert_fee numeric;
  v_received numeric;
  v_base_balance numeric;
  v_quote_balance numeric;
  v_previous_base numeric;
  v_previous_quote numeric;
  v_created_at timestamptz;
  v_event public.bsc_deposit_events%rowtype;
begin
  if new.status <> 'completed' or new.reference is null then return new; end if;

  if new.transaction_type='deposit' and new.asset='USD'
     and new.description ilike 'Automatic BSC USDT deposit%' then
    select * into v_event
      from public.bsc_deposit_events e
     where e.user_id=new.user_id
       and lower(e.tx_hash)||':'||e.log_index::text=lower(new.reference)
       and e.status='credited'
     limit 1;

    if found then
      select balance_usd into v_base_balance
        from public.wallets where user_id=new.user_id;
      perform private.hwc_enqueue_telegram_transaction_notification(
        new.user_id,
        'deposit:'||v_event.id::text||':completed',
        'deposit_completed',
        jsonb_build_object(
          'amount',v_event.amount,
          'coin','USDT',
          'network','BSC (BEP20)',
          'txid',v_event.tx_hash,
          'previous_balance',coalesce(v_base_balance,0)-v_event.amount,
          'new_balance',coalesce(v_base_balance,0),
          'status','Completed',
          'created_at',coalesce(v_event.credited_at,new.created_at)
        )
      );
    end if;
    return new;
  end if;

  if new.asset='HDC' and new.transaction_type in ('debit','credit') then
    select r.sender_user_id,r.recipient_user_id,r.gross_amount
      into v_sender,v_recipient,v_gross
      from private.hdc_transfer_requests r
     where r.transaction_id::text=new.reference
     limit 1;

    if found then
      select abs(amount) into v_gross
        from public.wallet_transactions
       where reference=new.reference and user_id=v_sender
         and asset='HDC' and transaction_type='debit' and status='completed'
       order by created_at limit 1;

      select amount into v_net
        from public.wallet_transactions
       where reference=new.reference and user_id=v_recipient
         and asset='HDC' and transaction_type='credit' and status='completed'
       order by created_at limit 1;

      if v_sender is null or v_recipient is null or v_gross is null or v_net is null then return new; end if;
      v_fee:=greatest(0,v_gross-v_net);

      select balance_hwc into v_sender_balance from public.wallets where user_id=v_sender;
      select balance_hwc into v_recipient_balance from public.wallets where user_id=v_recipient;

      perform private.hwc_enqueue_telegram_transaction_notification(
        v_sender,
        'transfer:'||new.reference||':sent',
        'transfer_sent',
        jsonb_build_object(
          'counterparty_user_id',v_recipient,
          'amount',v_gross,
          'gross_amount',v_gross,
          'net_amount',v_net,
          'fee',v_fee,
          'previous_balance',coalesce(v_sender_balance,0)+v_gross,
          'new_balance',coalesce(v_sender_balance,0),
          'status','Completed',
          'reference',new.reference,
          'created_at',new.created_at
        )
      );

      perform private.hwc_enqueue_telegram_transaction_notification(
        v_recipient,
        'transfer:'||new.reference||':received',
        'transfer_received',
        jsonb_build_object(
          'counterparty_user_id',v_sender,
          'amount',v_net,
          'gross_amount',v_gross,
          'net_amount',v_net,
          'fee',v_fee,
          'previous_balance',coalesce(v_recipient_balance,0)-v_net,
          'new_balance',coalesce(v_recipient_balance,0),
          'status','Completed',
          'reference',new.reference,
          'created_at',new.created_at
        )
      );
      return new;
    end if;
  end if;

  if new.transaction_type in ('debit','credit')
     and new.description ilike 'Asset conversion%' then
    select
      max(asset) filter (where description ilike 'Asset conversion amount%'),
      coalesce(sum(abs(amount)) filter (where description ilike 'Asset conversion amount%'),0),
      coalesce(sum(abs(amount)) filter (where description ilike 'Asset conversion fee%'),0),
      max(asset) filter (where description ilike 'Asset conversion received%'),
      coalesce(sum(amount) filter (where description ilike 'Asset conversion received%'),0),
      max(created_at)
    into v_base,v_net_input,v_convert_fee,v_quote,v_received,v_created_at
    from public.wallet_transactions
    where user_id=new.user_id and reference=new.reference and status='completed';

    if v_base is null or v_quote is null or v_net_input<=0 or v_received<=0 then return new; end if;

    select
      case v_base when 'HDC' then balance_hwc when 'USD' then balance_usd when 'AFN' then balance_afn else 0 end,
      case v_quote when 'HDC' then balance_hwc when 'USD' then balance_usd when 'AFN' then balance_afn else 0 end
    into v_base_balance,v_quote_balance
    from public.wallets where user_id=new.user_id;

    v_previous_base:=coalesce(v_base_balance,0)+v_net_input+v_convert_fee;
    v_previous_quote:=coalesce(v_quote_balance,0)-v_received;

    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'convert:'||new.reference||':'||new.user_id::text,
      'convert_completed',
      jsonb_build_object(
        'from_coin',v_base,
        'sent_amount',v_net_input+v_convert_fee,
        'to_coin',v_quote,
        'received_amount',v_received,
        'exchange_rate',v_received/v_net_input,
        'fee',v_convert_fee,
        'previous_from_balance',v_previous_base,
        'new_from_balance',coalesce(v_base_balance,0),
        'previous_to_balance',v_previous_quote,
        'new_to_balance',coalesce(v_quote_balance,0),
        'status','Completed',
        'reference',new.reference,
        'created_at',coalesce(v_created_at,new.created_at)
      )
    );
  end if;

  return new;
end;
$function$;

drop trigger if exists hwc_telegram_wallet_transaction_notify on public.wallet_transactions;
create constraint trigger hwc_telegram_wallet_transaction_notify
after insert on public.wallet_transactions
deferrable initially deferred
for each row execute function private.hwc_enqueue_telegram_wallet_transaction();

create or replace function public.hwc_claim_telegram_transaction_notifications(p_limit integer default 25)
returns table(id uuid,user_id uuid,event_type text,payload jsonb,attempt_count integer)
language plpgsql
security definer
set search_path to ''
as $function$
begin
  update private.telegram_transaction_notification_outbox
     set status='uncertain',
         locked_at=null,
         last_error='Worker ended after claiming this notification; delivery outcome is unknown, so automatic resend was blocked.'
   where status='processing'
     and locked_at < now()-interval '5 minutes';

  return query
  with candidates as (
    select q.id
      from private.telegram_transaction_notification_outbox q
     where q.status='pending' and q.next_attempt_at<=now()
     order by q.created_at
     for update skip locked
     limit greatest(1,least(coalesce(p_limit,25),100))
  ), claimed as (
    update private.telegram_transaction_notification_outbox q
       set status='processing',locked_at=now(),attempt_count=q.attempt_count+1
      from candidates c
     where q.id=c.id
    returning q.id,q.user_id,q.event_type,q.payload,q.attempt_count
  )
  select c.id,c.user_id,c.event_type,c.payload,c.attempt_count from claimed c;
end;
$function$;

create or replace function public.hwc_finish_telegram_transaction_notification(
  p_id uuid,
  p_result text,
  p_message_id bigint default null,
  p_error text default null,
  p_retry_after_seconds integer default 60
) returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_status text;
begin
  if p_result not in ('sent','retry','failed','uncertain','skipped') then
    raise exception 'Invalid notification result.';
  end if;

  if p_result='retry' then
    update private.telegram_transaction_notification_outbox
       set status=case when attempt_count<5 then 'pending' else 'failed' end,
           next_attempt_at=now()+make_interval(secs=>greatest(1,least(coalesce(p_retry_after_seconds,60),3600))),
           locked_at=null,
           last_error=left(coalesce(p_error,'Telegram temporarily rejected the request.'),1000)
     where id=p_id and status='processing';
  elsif p_result='sent' then
    update private.telegram_transaction_notification_outbox
       set status='sent',sent_at=now(),telegram_message_id=p_message_id,locked_at=null,last_error=null
     where id=p_id and status='processing';
  elsif p_result='skipped' then
    update private.telegram_transaction_notification_outbox
       set status='skipped',locked_at=null,last_error=left(coalesce(p_error,'Delivery skipped.'),1000)
     where id=p_id and status='processing';
  elsif p_result='uncertain' then
    update private.telegram_transaction_notification_outbox
       set status='uncertain',locked_at=null,last_error=left(coalesce(p_error,'Telegram delivery outcome is unknown; automatic resend blocked.'),1000)
     where id=p_id and status='processing';
  else
    update private.telegram_transaction_notification_outbox
       set status='failed',locked_at=null,last_error=left(coalesce(p_error,'Telegram rejected the notification.'),1000)
     where id=p_id and status='processing';
  end if;
  return found;
end;
$function$;

revoke all on function public.hwc_claim_telegram_transaction_notifications(integer) from public,anon,authenticated;
revoke all on function public.hwc_finish_telegram_transaction_notification(uuid,text,bigint,text,integer) from public,anon,authenticated;
grant execute on function public.hwc_claim_telegram_transaction_notifications(integer) to service_role;
grant execute on function public.hwc_finish_telegram_transaction_notification(uuid,text,bigint,text,integer) to service_role;

do $schedule$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id from cron.job where jobname='hewad-user-transaction-notify';
  if v_job_id is not null then perform cron.unschedule(v_job_id); end if;

  perform cron.schedule(
    'hewad-user-transaction-notify',
    '* * * * *',
    $command$
      select net.http_post(
        url := 'https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-user-transaction-notify',
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'x-admin-notify-secret',(select decrypted_secret from vault.decrypted_secrets where name='admin_bot_notification_secret')
        ),
        body := '{"mode":"drain"}'::jsonb,
        timeout_milliseconds := 10000
      );
    $command$
  );
end;
$schedule$;

commit;
