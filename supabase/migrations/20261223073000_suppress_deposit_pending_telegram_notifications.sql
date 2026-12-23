begin;

create or replace function private.hwc_enqueue_telegram_deposit_event()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.user_id is null then return new; end if;

  -- Automatic deposits are announced only after the existing wallet-credit
  -- flow confirms the deposit and updates the user's balance.
  -- pending_sweep remains an internal state and creates no Telegram message.
  if new.status='below_minimum' then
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

update private.telegram_transaction_notification_outbox
   set status='skipped',
       locked_at=null,
       last_error='Deposit Pending notifications are disabled by product requirement.'
 where event_type='deposit_pending'
   and status in ('pending','processing');

commit;
