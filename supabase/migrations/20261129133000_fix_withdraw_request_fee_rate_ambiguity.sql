-- Resolve PL/pgSQL variable/column ambiguity in the member withdrawal request RPC.
create or replace function private.hwc_create_withdrawal_request(
 p_asset text,
 p_amount numeric,
 p_withdrawal_method text,
 p_destination text,
 p_request_key uuid default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  u uuid := (select auth.uid());
  kyc text;
  st text;
  rid uuid;
  used numeric := 0;
  fee_rate numeric := 0;
  fee numeric := 0;
  net numeric := 0;
  mn numeric := 0;
  mx numeric := 0;
  rolling_max numeric := 0;
  nofee boolean := false;
  nomin boolean := true;
  nomax boolean := true;
  no_rolling boolean := true;
  amt numeric;
  required_min numeric := 1;
begin
  if u is null then raise exception 'Authentication required.'; end if;
  if upper(coalesce(p_asset,'')) not in ('USD','USDT') then
    raise exception 'Only USDT withdrawals are currently available on BEP20.';
  end if;
  if p_request_key is not null then
    perform pg_advisory_xact_lock(hashtextextended(u::text||':'||p_request_key::text,0));
    select wr.id into rid from public.withdrawal_requests as wr
    where wr.user_id=u and wr.request_key=p_request_key;
    if rid is not null then return rid; end if;
  end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Enter a valid amount.'; end if;
  if upper(coalesce(trim(p_withdrawal_method),'')) <> 'BEP20' then
    raise exception 'Only BEP20 network is supported.';
  end if;
  if p_destination is null or trim(p_destination) !~ '^0x[a-fA-F0-9]{40}$' then
    raise exception 'Enter a valid BEP20 wallet address.';
  end if;
  select pr.kyc_status,pr.account_status into kyc,st
  from public.profiles as pr where pr.id=u;
  if st is distinct from 'active' then raise exception 'Your account must be active to withdraw.'; end if;
  if kyc is distinct from 'approved' then raise exception 'KYC verification must be approved before withdrawal.'; end if;
  select ps.fee_rate,ps.no_fee,ps.min_amount,ps.no_minimum,ps.max_amount,ps.no_maximum,
         ps.max_24h_amount,ps.no_rolling_24h_maximum
  into fee_rate,nofee,mn,nomin,mx,nomax,rolling_max,no_rolling
  from public.withdrawal_policy_settings as ps where ps.asset='USD';
  if not found then raise exception 'Withdrawal settings unavailable.'; end if;
  required_min := case when nomin then 1 else greatest(1,mn) end;
  amt := round(p_amount,8);
  if amt < required_min then raise exception 'Minimum withdrawal is % USDT.',required_min; end if;
  if not nomax and mx > 0 and amt > mx then
    raise exception 'Maximum withdrawal per request is % USDT.',mx;
  end if;
  perform 1 from public.wallets as wa where wa.user_id=u for update;
  if not found then raise exception 'Wallet not found.'; end if;
  if not no_rolling and rolling_max > 0 then
    select coalesce(sum(wr.amount),0) into used
    from public.withdrawal_requests as wr
    where wr.user_id=u and wr.asset='USD'
      and wr.created_at >= now()-interval '24 hours'
      and wr.status in ('pending','approved','completed');
    if used+amt > rolling_max then
      raise exception 'Rolling 24-hour limit exceeded. Remaining: % USDT.',greatest(0,rolling_max-used);
    end if;
  end if;
  if not exists(select 1 from public.wallets as wa
    where wa.user_id=u and wa.balance_usd-wa.reserved_usd-wa.staked_usd >= amt) then
    raise exception 'Insufficient available USDT balance.';
  end if;
  fee := case when nofee then 0 else round(amt*fee_rate,8) end;
  net := round(amt-fee,8);
  update public.wallets as wa set reserved_usd=wa.reserved_usd+amt,updated_at=now() where wa.user_id=u;
  insert into public.withdrawal_requests(
    user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key
  ) values(
    u,'USD',amt,'BEP20',trim(p_destination),'BEP20',
    case when nofee then 0 else fee_rate end,fee,net,p_request_key
  ) returning id into rid;
  insert into public.notifications(user_id,title,body,notification_type)
  values(u,'Withdrawal request submitted',
    'Your BEP20 USDT withdrawal request has been sent for administrator review.','withdrawal');
  return rid;
end
$function$;
revoke all on function private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) from public,anon;
grant execute on function private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) to authenticated;
