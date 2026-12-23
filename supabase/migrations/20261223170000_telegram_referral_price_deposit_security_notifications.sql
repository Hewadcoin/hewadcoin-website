begin;

alter table private.telegram_transaction_notification_outbox
  drop constraint if exists telegram_transaction_notification_outbox_event_type_check;

alter table private.telegram_transaction_notification_outbox
  add constraint telegram_transaction_notification_outbox_event_type_check
  check (event_type = any (array[
    'deposit_pending','deposit_completed','deposit_rejected',
    'withdrawal_requested','withdrawal_completed','withdrawal_rejected',
    'transfer_sent','transfer_received','convert_completed',
    'staking_approved','staking_profit_distribution','staking_loss_distribution','staking_completed',
    'referral_member_kyc_approved','referral_commission_received','referral_member_joined',
    'account_password_changed','account_email_changed','account_phone_changed',
    'system_announcement','gift_redeemed','hdc_price_changed'
  ]::text[]));

create or replace function private.hwc_enqueue_telegram_auth_security()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if old.encrypted_password is distinct from new.encrypted_password then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.id,
      'account-password:'||new.id::text||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
      'account_password_changed',
      jsonb_build_object('changed_at',coalesce(new.updated_at,clock_timestamp()))
    );
  end if;

  if old.email is distinct from new.email and new.email_confirmed_at is not null then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.id,
      'account-email:'||new.id::text||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
      'account_email_changed',
      jsonb_build_object(
        'previous_email',old.email,
        'new_email',new.email,
        'changed_at',coalesce(new.updated_at,clock_timestamp())
      )
    );
  end if;

  if old.phone is distinct from new.phone then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.id,
      'account-phone:'||new.id::text||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
      'account_phone_changed',
      jsonb_build_object(
        'previous_phone',old.phone,
        'new_phone',new.phone,
        'changed_at',coalesce(new.updated_at,clock_timestamp())
      )
    );
  end if;

  return new;
end;
$function$;

drop trigger if exists hwc_telegram_auth_security on auth.users;
create trigger hwc_telegram_auth_security
after update of encrypted_password, email, phone on auth.users
for each row execute function private.hwc_enqueue_telegram_auth_security();

create or replace function private.hwc_enqueue_telegram_referral_member_joined()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.referred_by is null or new.referred_by = new.id then
    return new;
  end if;

  if tg_op = 'UPDATE' and old.referred_by is not distinct from new.referred_by then
    return new;
  end if;

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.referred_by,
    'referral-member-joined:'||new.id::text,
    'referral_member_joined',
    jsonb_build_object(
      'member_name',coalesce(nullif(trim(concat_ws(' ',new.first_name,new.last_name)),''),nullif(trim(new.username),''),'—'),
      'referral_code',new.referral_code,
      'joined_at',new.created_at
    )
  );

  return new;
end;
$function$;

drop trigger if exists hwc_telegram_referral_member_joined on public.profiles;
create trigger hwc_telegram_referral_member_joined
after insert or update of referred_by on public.profiles
for each row execute function private.hwc_enqueue_telegram_referral_member_joined();

create or replace function private.hwc_enqueue_telegram_afn_deposit_event()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_balance numeric(30,8) := 0;
begin
  if tg_op = 'UPDATE' and old.status is not distinct from new.status then
    return new;
  end if;

  if new.status not in ('approved','rejected') then
    return new;
  end if;

  select coalesce(balance_hwc,0)
    into v_balance
    from public.wallets
   where user_id = new.user_id;

  if new.status = 'approved' then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'afn-deposit:'||new.id::text||':approved',
      'deposit_completed',
      jsonb_build_object(
        'amount',new.hdc_amount,
        'coin','HDC',
        'network','HesabPay (AFN)',
        'txid',new.transaction_id,
        'previous_balance',greatest(0,coalesce(v_balance,0)-coalesce(new.hdc_amount,0)),
        'new_balance',coalesce(v_balance,0),
        'status','Completed',
        'created_at',coalesce(new.reviewed_at,new.updated_at,new.created_at)
      )
    );
  else
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.user_id,
      'afn-deposit:'||new.id::text||':rejected',
      'deposit_rejected',
      jsonb_build_object(
        'amount',new.hdc_amount,
        'coin','HDC',
        'network','HesabPay (AFN)',
        'txid',new.transaction_id,
        'reason',new.admin_note,
        'status','Rejected',
        'created_at',coalesce(new.reviewed_at,new.updated_at,new.created_at)
      )
    );
  end if;

  return new;
end;
$function$;

drop trigger if exists hwc_telegram_afn_deposit_event on public.afn_hdc_deposit_requests;
create trigger hwc_telegram_afn_deposit_event
after insert or update of status on public.afn_hdc_deposit_requests
for each row execute function private.hwc_enqueue_telegram_afn_deposit_event();

create or replace function private.hwc_enqueue_telegram_hdc_price_change()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_secret text;
  v_queued integer := 0;
begin
  if new.base_asset <> 'HDC'
     or new.quote_asset not in ('AFN','USD')
     or new.old_rate is null
     or new.new_rate is null
     or new.old_rate is not distinct from new.new_rate then
    return new;
  end if;

  insert into private.telegram_transaction_notification_outbox(
    user_id,event_key,event_type,payload
  )
  select
    l.user_id,
    'hdc-price:'||new.id::text||':'||l.user_id::text,
    'hdc_price_changed',
    jsonb_build_object(
      'quote_asset',new.quote_asset,
      'old_rate',new.old_rate,
      'new_rate',new.new_rate,
      'direction',case when new.new_rate > new.old_rate then 'up' else 'down' end,
      'changed_at',new.changed_at
    )
  from public.telegram_account_links l
  where l.telegram_user_id is not null
  on conflict(event_key) do nothing;

  get diagnostics v_queued = row_count;
  if v_queued = 0 then
    return new;
  end if;

  begin
    select decrypted_secret into v_secret
      from vault.decrypted_secrets
     where name='admin_bot_notification_secret'
     limit 1;

    if v_secret is not null then
      perform net.http_post(
        url := 'https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-user-transaction-notify',
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'x-admin-notify-secret',v_secret
        ),
        body := jsonb_build_object('mode','drain'),
        timeout_milliseconds := 10000
      );
    else
      raise warning 'Telegram HDC price notifications queued; dispatch secret is unavailable.';
    end if;
  exception when others then
    raise warning 'Telegram HDC price notification dispatch failed; events remain queued: %',sqlerrm;
  end;

  return new;
end;
$function$;

drop trigger if exists hwc_telegram_hdc_price_change on public.exchange_rate_history;
create trigger hwc_telegram_hdc_price_change
after insert on public.exchange_rate_history
for each row execute function private.hwc_enqueue_telegram_hdc_price_change();

commit;