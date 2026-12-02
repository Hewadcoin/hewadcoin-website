-- Derive AFN <-> USD cross rates through HDC when no direct pair exists.
create or replace function private.hwc_convert_assets(p_base_asset text,p_quote_asset text,p_amount numeric)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_base text := upper(coalesce(p_base_asset,''));
  v_quote text := upper(coalesce(p_quote_asset,''));
  v_rate numeric;
  v_fee_rate numeric := 0;
  v_fee_enabled boolean := false;
  v_fee numeric;
  v_net numeric;
  v_received numeric;
  v_amount numeric;
  v_scale integer;
  v_balance numeric;
  v_reserved numeric;
  v_staked numeric := 0;
  v_ref uuid := gen_random_uuid();
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  if v_base not in ('AFN','USD','HDC') or v_quote not in ('AFN','USD','HDC') or v_base=v_quote then
    raise exception 'Choose two different supported currencies: AFN, USD or HDC.';
  end if;
  if p_amount is null or p_amount<=0 or p_amount>1000000000000 then raise exception 'Invalid conversion amount.'; end if;
  v_scale:=case when v_base='HDC' then 8 else 2 end;
  v_amount:=round(p_amount,v_scale);
  if v_amount<=0 then raise exception 'Invalid conversion amount.'; end if;

  select rate into v_rate from public.exchange_rates
   where base_asset=v_base and quote_asset=v_quote and active=true order by updated_at desc limit 1;
  if v_rate is null or v_rate<=0 then
    select 1/rate into v_rate from public.exchange_rates
     where base_asset=v_quote and quote_asset=v_base and active=true and rate>0 order by updated_at desc limit 1;
  end if;
  if (v_rate is null or v_rate<=0) and v_base<>'HDC' and v_quote<>'HDC' then
    select
      coalesce(
        (select rate from public.exchange_rates where base_asset=v_base and quote_asset='HDC' and active=true order by updated_at desc limit 1),
        (select 1/rate from public.exchange_rates where base_asset='HDC' and quote_asset=v_base and active=true and rate>0 order by updated_at desc limit 1)
      )
      *
      coalesce(
        (select rate from public.exchange_rates where base_asset='HDC' and quote_asset=v_quote and active=true order by updated_at desc limit 1),
        (select 1/rate from public.exchange_rates where base_asset=v_quote and quote_asset='HDC' and active=true and rate>0 order by updated_at desc limit 1)
      )
    into v_rate;
  end if;
  if v_rate is null or v_rate<=0 then raise exception 'This conversion rate has not been configured by the administrator yet.'; end if;

  select fee_rate,fee_enabled into v_fee_rate,v_fee_enabled
   from public.convert_fee_policy_settings where base_asset=v_base;
  if not found then raise exception 'Conversion fee settings unavailable.'; end if;
  if not v_fee_enabled then v_fee_rate:=0; end if;
  v_fee:=round(v_amount*v_fee_rate,v_scale);
  v_net:=round(v_amount-v_fee,v_scale);
  if v_net<=0 then raise exception 'Amount is too small after the conversion fee.'; end if;
  v_received:=round(v_net*v_rate,case when v_quote='HDC' then 8 else 2 end);
  if v_received<=0 then raise exception 'Converted amount is too small.'; end if;

  insert into public.wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
  perform 1 from public.wallets where user_id=v_uid for update;
  if v_base='HDC' then
    select balance_hwc,reserved_hwc,0 into v_balance,v_reserved,v_staked from public.wallets where user_id=v_uid;
  elsif v_base='USD' then
    select balance_usd,reserved_usd,0 into v_balance,v_reserved,v_staked from public.wallets where user_id=v_uid;
  else
    select balance_afn,reserved_afn,staked_afn into v_balance,v_reserved,v_staked from public.wallets where user_id=v_uid;
  end if;
  if v_balance-coalesce(v_reserved,0)-coalesce(v_staked,0)<v_amount then raise exception 'Insufficient available balance.'; end if;

  if v_base='HDC' then update public.wallets set balance_hwc=balance_hwc-v_amount,updated_at=now() where user_id=v_uid;
  elsif v_base='USD' then update public.wallets set balance_usd=balance_usd-v_amount,updated_at=now() where user_id=v_uid;
  else update public.wallets set balance_afn=balance_afn-v_amount,updated_at=now() where user_id=v_uid; end if;

  if v_quote='HDC' then update public.wallets set balance_hwc=balance_hwc+v_received,updated_at=now() where user_id=v_uid;
  elsif v_quote='USD' then update public.wallets set balance_usd=balance_usd+v_received,updated_at=now() where user_id=v_uid;
  else update public.wallets set balance_afn=balance_afn+v_received,updated_at=now() where user_id=v_uid; end if;

  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(v_uid,v_base,-v_net,'debit','completed','Asset conversion amount (after fee)',v_ref::text,v_uid);
  if v_fee>0 then
    insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
    values(v_uid,v_base,-v_fee,'debit','completed','Asset conversion fee',v_ref::text,v_uid);
    insert into private.platform_fee_ledger(reference,fee_type,asset,gross_amount,fee_rate,fee_amount,net_amount,charged_user_id)
    values(v_ref::text,'conversion',v_base,v_amount,v_fee_rate,v_fee,v_net,v_uid);
  end if;
  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(v_uid,v_quote,v_received,'credit','completed','Asset conversion received (fee deducted)',v_ref::text,v_uid);

  return jsonb_build_object('success',true,'base_asset',v_base,'quote_asset',v_quote,'rate',v_rate,
    'fee_percent',v_fee_rate*100,'fee_enabled',v_fee_enabled,'fee',v_fee,'net_input',v_net,
    'received',v_received,'reference',v_ref);
end
$function$;

revoke all on function private.hwc_convert_assets(text,text,numeric) from public,anon;
grant execute on function private.hwc_convert_assets(text,text,numeric) to authenticated;

create or replace function public.hwc_convert_assets(p_base_asset text,p_quote_asset text,p_amount numeric)
returns jsonb language sql security definer set search_path to ''
as $function$ select private.hwc_convert_assets(p_base_asset,p_quote_asset,p_amount); $function$;
revoke all on function public.hwc_convert_assets(text,text,numeric) from public,anon;
grant execute on function public.hwc_convert_assets(text,text,numeric) to authenticated;