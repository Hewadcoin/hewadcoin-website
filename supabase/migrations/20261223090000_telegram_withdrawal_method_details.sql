begin;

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
        'withdrawal_method',new.withdrawal_method,
        'network',coalesce(new.network,new.withdrawal_method),
        'destination',new.destination,
        'binance_account_name',new.binance_account_name,
        'binance_uid',new.binance_uid,
        'fee',coalesce(new.fee_amount,0),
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
        'withdrawal_method',new.withdrawal_method,
        'network',coalesce(new.network,new.withdrawal_method),
        'destination',new.destination,
        'binance_account_name',new.binance_account_name,
        'binance_uid',new.binance_uid,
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
        'withdrawal_method',new.withdrawal_method,
        'network',coalesce(new.network,new.withdrawal_method),
        'destination',new.destination,
        'binance_account_name',new.binance_account_name,
        'binance_uid',new.binance_uid,
        'reason',new.admin_note,
        'status','Rejected',
        'created_at',coalesce(new.rejected_at,new.reviewed_at,now())
      )
    );
  end if;
  return new;
end;
$function$;

commit;
