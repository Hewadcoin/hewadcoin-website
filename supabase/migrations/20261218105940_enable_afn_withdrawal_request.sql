create or replace function private.hwc_afn_withdraw_request(p_amount numeric, p_account text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  u uuid := (select auth.uid());
  kyc text; st text; rid uuid;
  fee_rate numeric := 0; nofee boolean := true;
  mn numeric := 0; nomin boolean := true;
  mx numeric := 0; nomax boolean := true;
  rolling_max numeric := 0; no_rolling boolean := true;
  used numeric := 0;
  amt numeric; fee numeric := 0; net numeric := 0;
  acct text;
begin
  if u is null then raise exception 'Authentication required.' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('afn_withdraw:'||u::text,0));

  amt := round(coalesce(p_amount,0),2);
  if amt <= 0 or amt > 1000000000 then raise exception 'Enter a valid AFN amount.'; end if;
  acct := trim(coalesce(p_account,''));
  if acct !~ '^\+?[0-9]{9,15}$' then
    raise exception 'Enter a valid Account Pay / HesabPay number.';
  end if;

  select pr.kyc_status, pr.account_status into kyc, st from public.profiles pr where pr.id=u;
  if st is distinct from 'active' then raise exception 'Your account must be active to withdraw.'; end if;
  if kyc is distinct from 'approved' then raise exception 'KYC verification must be approved before withdrawal.'; end if;

  -- double-click protection: identical pending request created in the last 20 seconds
  select wr.id into rid from public.withdrawal_requests wr
   where wr.user_id=u and wr.asset='AFN' and wr.status='pending'
     and wr.amount=amt and wr.destination=acct and wr.created_at > now()-interval '20 seconds'
   order by wr.created_at desc limit 1;
  if rid is not null then return rid; end if;

  select ps.fee_rate, ps.no_fee, ps.min_amount, ps.no_minimum, ps.max_amount, ps.no_maximum,
         ps.max_24h_amount, ps.no_rolling_24h_maximum
    into fee_rate, nofee, mn, nomin, mx, nomax, rolling_max, no_rolling
    from public.withdrawal_policy_settings ps where ps.asset='AFN';
  if not found then raise exception 'Withdrawal settings unavailable.'; end if;

  if amt < greatest(1, case when nomin then 0 else mn end) then
    raise exception 'Minimum AFN withdrawal is % AFN.', greatest(1, case when nomin then 0 else mn end);
  end if;
  if not nomax and mx > 0 and amt > mx then
    raise exception 'Maximum AFN withdrawal per request is % AFN.', mx;
  end if;

  perform 1 from public.wallets wa where wa.user_id=u for update;
  if not found then raise exception 'Wallet not found.'; end if;

  if not no_rolling and rolling_max > 0 then
    select coalesce(sum(wr.amount),0) into used from public.withdrawal_requests wr
     where wr.user_id=u and wr.asset='AFN' and wr.created_at >= now()-interval '24 hours'
       and wr.status in ('pending','approved','completed');
    if used + amt > rolling_max then
      raise exception 'Rolling 24-hour limit exceeded. Remaining: % AFN.', greatest(0, rolling_max-used);
    end if;
  end if;

  fee := case when nofee then 0 else round(amt*fee_rate,2) end;
  net := round(amt-fee,2);
  if net <= 0 then raise exception 'Amount is too small after fees.'; end if;

  update public.wallets wa
     set reserved_afn = wa.reserved_afn + amt, updated_at = now()
   where wa.user_id=u and wa.balance_afn - wa.reserved_afn - wa.staked_afn >= amt;
  if not found then raise exception 'Insufficient available AFN balance.'; end if;

  insert into public.withdrawal_requests(
    user_id, asset, amount, withdrawal_method, destination, network,
    fee_rate, fee_amount, net_amount
  ) values (
    u, 'AFN', amt, 'ACCOUNT PAY', acct, 'ACCOUNT PAY',
    case when nofee then 0 else fee_rate end, fee, net
  ) returning id into rid;

  insert into public.notifications(user_id,title,body,notification_type)
  values(u,'AFN withdrawal request submitted',
    'Your AFN withdrawal request was sent for administrator review. The amount is reserved until it is paid or rejected.',
    'withdrawal');
  return rid;
end
$function$;

revoke all on function private.hwc_afn_withdraw_request(numeric,text) from public, anon;
