-- Immediate USD withdrawal debit with refundable admin rejection; legacy reserved requests remain compatible.
ALTER TABLE public.withdrawal_requests ADD COLUMN IF NOT EXISTS balance_debited_at timestamptz;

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
  if p_destination is null or trim(p_destination) !~ '^0x[a-fA-F0-9]{40}

CREATE OR REPLACE FUNCTION private.hwc_create_binance_uid_withdrawal_request(p_amount numeric, p_account_name text, p_binance_uid text, p_request_key uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE u uuid:=auth.uid(); kyc text; st text; rid uuid; amt numeric; fee_rate numeric:=0; fee numeric:=0; net numeric:=0;
 mn numeric:=0; mx numeric:=0; nofee boolean:=true; nomin boolean:=true; nomax boolean:=true; BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING errcode='42501'; END IF;
 IF p_request_key IS NOT NULL THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(u::text||':'||p_request_key::text,0));
  SELECT id INTO rid FROM public.withdrawal_requests WHERE user_id=u AND request_key=p_request_key;
  IF rid IS NOT NULL THEN RETURN rid; END IF;
 END IF;
 IF p_amount IS NULL OR p_amount<=0 THEN RAISE EXCEPTION 'Enter a valid withdrawal amount.'; END IF;
 IF p_account_name IS NULL OR length(trim(p_account_name)) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Enter a valid Binance account name.'; END IF;
 IF p_binance_uid IS NULL OR trim(p_binance_uid)!~'^[0-9]{5,20}$' THEN RAISE EXCEPTION 'Enter a valid numeric Binance UID.'; END IF;
 SELECT pr.kyc_status,pr.account_status INTO kyc,st FROM public.profiles pr WHERE pr.id=u;
 IF st IS DISTINCT FROM 'active' THEN RAISE EXCEPTION 'Your account must be active to withdraw.'; END IF;
 IF kyc IS DISTINCT FROM 'approved' THEN RAISE EXCEPTION 'KYC verification must be approved before withdrawal.'; END IF;
 SELECT fee_rate,no_fee,min_amount,no_minimum,max_amount,no_maximum INTO fee_rate,nofee,mn,nomin,mx,nomax FROM private.binance_uid_withdrawal_policy WHERE id=true;
 IF NOT FOUND THEN RAISE EXCEPTION 'Binance UID withdrawal settings unavailable.'; END IF;
 amt:=round(p_amount,8);
 IF amt < greatest(2, CASE WHEN nomin THEN 0 ELSE mn END) THEN
  RAISE EXCEPTION 'Minimum Binance UID withdrawal is % USDT.',greatest(2, CASE WHEN nomin THEN 0 ELSE mn END);
 END IF;
 IF NOT nomax AND mx>0 AND amt>mx THEN RAISE EXCEPTION 'Maximum Binance UID withdrawal is % USDT.',mx; END IF;
 PERFORM 1 FROM public.wallets wa WHERE wa.user_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.wallets wa WHERE wa.user_id=u AND wa.balance_usd-wa.reserved_usd-wa.staked_usd>=amt) THEN RAISE EXCEPTION 'Insufficient available USDT balance.'; END IF;
 fee:=CASE WHEN nofee THEN 0 ELSE round(amt*fee_rate,8) END; net:=round(amt-fee,8);
 IF net<=0 THEN RAISE EXCEPTION 'Net payout must be greater than zero.'; END IF;
 UPDATE public.wallets SET balance_usd=balance_usd-amt,updated_at=now() WHERE user_id=u AND balance_usd-reserved_usd-staked_usd>=amt;
 IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient available USDT balance.'; END IF;
 INSERT INTO public.withdrawal_requests(user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key,binance_account_name,binance_uid,balance_debited_at)
 VALUES(u,'USD',amt,'BINANCE_UID',trim(p_binance_uid),'BINANCE_UID',CASE WHEN nofee THEN 0 ELSE fee_rate END,fee,net,p_request_key,trim(p_account_name),trim(p_binance_uid),now())
 RETURNING id INTO rid;
 INSERT INTO public.notifications(user_id,title,body,notification_type) VALUES(u,'Binance UID withdrawal request submitted',
 'Your Binance UID USDT withdrawal request has been sent for administrator review.','withdrawal');
 RETURN rid;
END; $function$


CREATE OR REPLACE FUNCTION private.hwc_get_binance_uid_withdrawal_policy()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE s private.binance_uid_withdrawal_policy%rowtype;

create or replace function private.hwc_review_financial_request(
 p_request_type text,
 p_request_id uuid,
 p_decision text,
 p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
 u uuid := (select auth.uid());
 d public.deposit_requests%rowtype;
 w public.withdrawal_requests%rowtype;
 wallet_found boolean := false;
begin
 if u is null then raise exception 'Authentication required.'; end if;
 if (p_request_type='deposit' and not public.admin_mgmt_has_permission('deposit_management'))
 or (p_request_type='withdrawal' and not public.admin_mgmt_has_permission('withdraw_management')) then
  raise exception 'Permission denied for this financial request type.' using errcode='42501';
 end if;
 if p_decision not in ('approved','rejected') then raise exception 'Invalid decision.'; end if;
 if p_admin_note is not null and length(p_admin_note)>1000 then raise exception 'Admin note is too long.'; end if;

 if p_request_type='deposit' then
  select * into d from public.deposit_requests where id=p_request_id for update;
  if not found then raise exception 'Deposit request not found.'; end if;
  if d.status<>'pending' then raise exception 'This request has already been reviewed.'; end if;
  if p_decision='approved' then
   insert into public.wallets(user_id) values(d.user_id) on conflict(user_id) do nothing;
   if d.asset='HDC' then
    update public.wallets set balance_hwc=balance_hwc+d.amount,updated_at=now() where user_id=d.user_id;
   elsif d.asset='USD' then
    update public.wallets set balance_usd=balance_usd+d.amount,updated_at=now() where user_id=d.user_id;
   else
    update public.wallets set balance_afn=balance_afn+d.amount,updated_at=now() where user_id=d.user_id;
   end if;
   insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
   values(d.user_id,d.asset,d.amount,'deposit','completed','Deposit approved',d.id::text,u);
  end if;
  update public.deposit_requests set status=p_decision,admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now() where id=p_request_id;
  insert into public.notifications(user_id,title,body,notification_type)
  values(d.user_id,'Deposit request '||p_decision,
   case when p_decision='approved' then 'Your deposit was approved and your wallet was credited.'
   else coalesce(nullif(trim(p_admin_note),''),'Your deposit request was rejected.') end,'deposit');

 elsif p_request_type='withdrawal' then
  select * into w from public.withdrawal_requests where id=p_request_id for update;
  if not found then raise exception 'Withdrawal request not found.'; end if;

  if p_decision='approved' then
   if w.status='pending' then
    -- The original request already has its amount reserved.
    null;
   elsif w.status='rejected' then
    if w.approved_at is not null then
     raise exception 'This rejected request has already been re-approved once.';
    end if;
    perform 1 from public.wallets where user_id=w.user_id for update;
    if not found then raise exception 'Member wallet not found.'; end if;
    if w.asset='USD' then
     update public.wallets set balance_usd=balance_usd-w.amount,updated_at=now()
      where user_id=w.user_id and balance_usd-reserved_usd-staked_usd>=w.amount;
    elsif w.asset='HDC' then
     update public.wallets
       set reserved_hwc=reserved_hwc+w.amount,updated_at=now()
       where user_id=w.user_id and balance_hwc-reserved_hwc-staked_hwc>=w.amount;
    elsif w.asset='AFN' then
     update public.wallets
       set reserved_afn=reserved_afn+w.amount,updated_at=now()
       where user_id=w.user_id and balance_afn-reserved_afn-staked_afn>=w.amount;
    else
     raise exception 'Unsupported withdrawal asset.';
    end if;
    if not found then raise exception 'Insufficient available balance to re-approve this request.'; end if;
    if w.asset='USD' then update public.withdrawal_requests set balance_debited_at=now() where id=p_request_id; end if;
   else
    raise exception 'This request cannot be approved again.';
   end if;

   update public.withdrawal_requests
    set status='approved',admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now(),
        approved_at=coalesce(approved_at,now())
    where id=p_request_id;

  else
   if w.status<>'pending' then
    raise exception 'Only pending withdrawal requests can be rejected.';
   end if;
   if w.asset='USD' and w.balance_debited_at is not null then
    update public.wallets set balance_usd=balance_usd+w.amount,updated_at=now() where user_id=w.user_id;
   elsif w.asset='HDC' then
    update public.wallets set reserved_hwc=reserved_hwc-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_hwc>=w.amount;
   elsif w.asset='USD' then
    update public.wallets set reserved_usd=reserved_usd-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_usd>=w.amount;
   elsif w.asset='AFN' then
    update public.wallets set reserved_afn=reserved_afn-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_afn>=w.amount;
   else
    raise exception 'Unsupported withdrawal asset.';
   end if;
   if not found then raise exception 'Reserved balance could not be released.'; end if;
   update public.withdrawal_requests
    set status='rejected',admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now(),rejected_at=now(),balance_debited_at=case when w.asset='USD' then null else balance_debited_at end
    where id=p_request_id;
  end if;

  insert into public.notifications(user_id,title,body,notification_type)
  values(w.user_id,
   case when p_decision='approved' then 'Withdrawal request approved' else 'Withdrawal request rejected' end,
   case when p_decision='approved' then
    'Your withdrawal request was approved for manual payout. It is not complete until its transaction hash is recorded.'
   else coalesce(nullif(trim(p_admin_note),''),case when w.asset='USD' then 'Your withdrawal request was rejected and the deducted amount was refunded to your balance.' else 'Your withdrawal request was rejected and reserved funds were released.' end) end,
   'withdrawal');

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(u,w.user_id,
   case when p_decision='rejected' then 'withdrawal_rejected'
        when w.status='rejected' then 'withdrawal_reapproved'
        else 'withdrawal_accepted' end,
   jsonb_build_object('request_id',w.id,'asset',w.asset,'amount',w.amount,'network',w.network,
    'destination',w.destination,'admin_note',p_admin_note,'previous_status',w.status));

 else
  raise exception 'Unknown request type.';
 end if;
 return jsonb_build_object('success',true,'status',p_decision);
end
$function$;

CREATE OR REPLACE FUNCTION private.hwc_admin_complete_withdrawal(p_request_id uuid, p_tx_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE u uuid:=auth.uid(); w public.withdrawal_requests%rowtype; BEGIN
 IF u IS NULL OR NOT public.admin_mgmt_has_permission('withdraw_management') THEN RAISE EXCEPTION 'Withdraw Management permission required.' USING errcode='42501'; END IF;
 IF p_tx_hash IS NULL OR length(trim(p_tx_hash)) NOT BETWEEN 5 AND 160 THEN RAISE EXCEPTION 'Enter the transaction hash or payout reference.'; END IF;
 SELECT * INTO w FROM public.withdrawal_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Withdrawal request not found.'; END IF;
 IF w.status<>'approved' THEN RAISE EXCEPTION 'Accept the request before completing it.'; END IF;
 IF upper(coalesce(w.network,''))='BEP20' AND trim(p_tx_hash)!~'^0x[a-fA-F0-9]{64}$' THEN RAISE EXCEPTION 'BEP20 transaction hash must be 0x followed by 64 hexadecimal characters.'; END IF;
 IF upper(coalesce(w.network,'')) NOT IN('BEP20','ACCOUNT PAY','BINANCE_UID') THEN RAISE EXCEPTION 'Unsupported payout network.'; END IF;
 IF w.balance_debited_at IS NULL THEN
  IF w.asset='HDC' THEN UPDATE public.wallets SET balance_hwc=balance_hwc-w.amount,reserved_hwc=reserved_hwc-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_hwc>=w.amount AND reserved_hwc>=w.amount;
  ELSIF w.asset='USD' THEN UPDATE public.wallets SET balance_usd=balance_usd-w.amount,reserved_usd=reserved_usd-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_usd>=w.amount AND reserved_usd>=w.amount;
  ELSE UPDATE public.wallets SET balance_afn=balance_afn-w.amount,reserved_afn=reserved_afn-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_afn>=w.amount AND reserved_afn>=w.amount; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet reservation could not be reconciled.'; END IF;
 END IF;
 UPDATE public.withdrawal_requests SET status='completed',tx_hash=trim(p_tx_hash),completed_by=u,completed_at=now() WHERE id=p_request_id;
 INSERT INTO public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
 VALUES(w.user_id,w.asset,-w.amount,'withdrawal','completed',CASE WHEN upper(coalesce(w.network,''))='BINANCE_UID' THEN 'Binance UID withdrawal completed' ELSE 'Withdrawal completed' END,w.id::text,u);
 INSERT INTO public.notifications(user_id,title,body,notification_type) VALUES(w.user_id,'Withdrawal completed',
 'Your withdrawal was completed after the payout reference was recorded: '||trim(p_tx_hash),'withdrawal');
 INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 VALUES(u,w.user_id,'withdrawal_completed',jsonb_build_object('request_id',w.id,'asset',w.asset,'amount',w.amount,'fee_amount',w.fee_amount,'net_amount',w.net_amount,'network',w.network,'destination',w.destination,'tx_hash',trim(p_tx_hash)));
 RETURN jsonb_build_object('success',true,'status','completed','tx_hash',trim(p_tx_hash));
END; $function$


CREATE OR REPLACE FUNCTION private.hwc_admin_update_binance_uid_withdrawal_policy(p_fee_percent numeric, p_no_fee boolean, p_min_amount numeric, p_no_minimum boolean, p_max_amount numeric, p_no_maximum boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE u uuid:=auth.uid();

REVOKE ALL ON FUNCTION private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION private.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION private.hwc_review_financial_request(text,uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_review_financial_request(text,uuid,text,text) TO authenticated;
REVOKE ALL ON FUNCTION private.hwc_admin_complete_withdrawal(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_admin_complete_withdrawal(uuid,text) TO authenticated;
 then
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
  required_min := greatest(2, case when nomin then 0 else mn end);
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
  update public.wallets as wa set balance_usd=wa.balance_usd-amt,updated_at=now() where wa.user_id=u and wa.balance_usd-wa.reserved_usd-wa.staked_usd>=amt;
  if not found then raise exception 'Insufficient available USDT balance.'; end if;
  insert into public.withdrawal_requests(
    user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key,balance_debited_at
  ) values(
    u,'USD',amt,'BEP20',trim(p_destination),'BEP20',
    case when nofee then 0 else fee_rate end,fee,net,p_request_key,now()
  ) returning id into rid;
  insert into public.notifications(user_id,title,body,notification_type)
  values(u,'Withdrawal request submitted',
    'Your BEP20 USDT withdrawal request has been sent for administrator review.','withdrawal');
  return rid;
end
$function$;

CREATE OR REPLACE FUNCTION private.hwc_create_binance_uid_withdrawal_request(p_amount numeric, p_account_name text, p_binance_uid text, p_request_key uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE u uuid:=auth.uid(); kyc text; st text; rid uuid; amt numeric; fee_rate numeric:=0; fee numeric:=0; net numeric:=0;
 mn numeric:=0; mx numeric:=0; nofee boolean:=true; nomin boolean:=true; nomax boolean:=true; BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING errcode='42501'; END IF;
 IF p_request_key IS NOT NULL THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(u::text||':'||p_request_key::text,0));
  SELECT id INTO rid FROM public.withdrawal_requests WHERE user_id=u AND request_key=p_request_key;
  IF rid IS NOT NULL THEN RETURN rid; END IF;
 END IF;
 IF p_amount IS NULL OR p_amount<=0 THEN RAISE EXCEPTION 'Enter a valid withdrawal amount.'; END IF;
 IF p_account_name IS NULL OR length(trim(p_account_name)) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Enter a valid Binance account name.'; END IF;
 IF p_binance_uid IS NULL OR trim(p_binance_uid)!~'^[0-9]{5,20}$' THEN RAISE EXCEPTION 'Enter a valid numeric Binance UID.'; END IF;
 SELECT pr.kyc_status,pr.account_status INTO kyc,st FROM public.profiles pr WHERE pr.id=u;
 IF st IS DISTINCT FROM 'active' THEN RAISE EXCEPTION 'Your account must be active to withdraw.'; END IF;
 IF kyc IS DISTINCT FROM 'approved' THEN RAISE EXCEPTION 'KYC verification must be approved before withdrawal.'; END IF;
 SELECT fee_rate,no_fee,min_amount,no_minimum,max_amount,no_maximum INTO fee_rate,nofee,mn,nomin,mx,nomax FROM private.binance_uid_withdrawal_policy WHERE id=true;
 IF NOT FOUND THEN RAISE EXCEPTION 'Binance UID withdrawal settings unavailable.'; END IF;
 amt:=round(p_amount,8);
 IF amt < greatest(2, CASE WHEN nomin THEN 0 ELSE mn END) THEN
  RAISE EXCEPTION 'Minimum Binance UID withdrawal is % USDT.',greatest(2, CASE WHEN nomin THEN 0 ELSE mn END);
 END IF;
 IF NOT nomax AND mx>0 AND amt>mx THEN RAISE EXCEPTION 'Maximum Binance UID withdrawal is % USDT.',mx; END IF;
 PERFORM 1 FROM public.wallets wa WHERE wa.user_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.wallets wa WHERE wa.user_id=u AND wa.balance_usd-wa.reserved_usd-wa.staked_usd>=amt) THEN RAISE EXCEPTION 'Insufficient available USDT balance.'; END IF;
 fee:=CASE WHEN nofee THEN 0 ELSE round(amt*fee_rate,8) END; net:=round(amt-fee,8);
 IF net<=0 THEN RAISE EXCEPTION 'Net payout must be greater than zero.'; END IF;
 UPDATE public.wallets SET balance_usd=balance_usd-amt,updated_at=now() WHERE user_id=u AND balance_usd-reserved_usd-staked_usd>=amt;
 IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient available USDT balance.'; END IF;
 INSERT INTO public.withdrawal_requests(user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key,binance_account_name,binance_uid,balance_debited_at)
 VALUES(u,'USD',amt,'BINANCE_UID',trim(p_binance_uid),'BINANCE_UID',CASE WHEN nofee THEN 0 ELSE fee_rate END,fee,net,p_request_key,trim(p_account_name),trim(p_binance_uid),now())
 RETURNING id INTO rid;
 INSERT INTO public.notifications(user_id,title,body,notification_type) VALUES(u,'Binance UID withdrawal request submitted',
 'Your Binance UID USDT withdrawal request has been sent for administrator review.','withdrawal');
 RETURN rid;
END; $function$


CREATE OR REPLACE FUNCTION private.hwc_get_binance_uid_withdrawal_policy()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE s private.binance_uid_withdrawal_policy%rowtype;

create or replace function private.hwc_review_financial_request(
 p_request_type text,
 p_request_id uuid,
 p_decision text,
 p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
 u uuid := (select auth.uid());
 d public.deposit_requests%rowtype;
 w public.withdrawal_requests%rowtype;
 wallet_found boolean := false;
begin
 if u is null then raise exception 'Authentication required.'; end if;
 if (p_request_type='deposit' and not public.admin_mgmt_has_permission('deposit_management'))
 or (p_request_type='withdrawal' and not public.admin_mgmt_has_permission('withdraw_management')) then
  raise exception 'Permission denied for this financial request type.' using errcode='42501';
 end if;
 if p_decision not in ('approved','rejected') then raise exception 'Invalid decision.'; end if;
 if p_admin_note is not null and length(p_admin_note)>1000 then raise exception 'Admin note is too long.'; end if;

 if p_request_type='deposit' then
  select * into d from public.deposit_requests where id=p_request_id for update;
  if not found then raise exception 'Deposit request not found.'; end if;
  if d.status<>'pending' then raise exception 'This request has already been reviewed.'; end if;
  if p_decision='approved' then
   insert into public.wallets(user_id) values(d.user_id) on conflict(user_id) do nothing;
   if d.asset='HDC' then
    update public.wallets set balance_hwc=balance_hwc+d.amount,updated_at=now() where user_id=d.user_id;
   elsif d.asset='USD' then
    update public.wallets set balance_usd=balance_usd+d.amount,updated_at=now() where user_id=d.user_id;
   else
    update public.wallets set balance_afn=balance_afn+d.amount,updated_at=now() where user_id=d.user_id;
   end if;
   insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
   values(d.user_id,d.asset,d.amount,'deposit','completed','Deposit approved',d.id::text,u);
  end if;
  update public.deposit_requests set status=p_decision,admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now() where id=p_request_id;
  insert into public.notifications(user_id,title,body,notification_type)
  values(d.user_id,'Deposit request '||p_decision,
   case when p_decision='approved' then 'Your deposit was approved and your wallet was credited.'
   else coalesce(nullif(trim(p_admin_note),''),'Your deposit request was rejected.') end,'deposit');

 elsif p_request_type='withdrawal' then
  select * into w from public.withdrawal_requests where id=p_request_id for update;
  if not found then raise exception 'Withdrawal request not found.'; end if;

  if p_decision='approved' then
   if w.status='pending' then
    -- The original request already has its amount reserved.
    null;
   elsif w.status='rejected' then
    if w.approved_at is not null then
     raise exception 'This rejected request has already been re-approved once.';
    end if;
    perform 1 from public.wallets where user_id=w.user_id for update;
    if not found then raise exception 'Member wallet not found.'; end if;
    if w.asset='USD' then
     update public.wallets set balance_usd=balance_usd-w.amount,updated_at=now()
      where user_id=w.user_id and balance_usd-reserved_usd-staked_usd>=w.amount;
    elsif w.asset='HDC' then
     update public.wallets
       set reserved_hwc=reserved_hwc+w.amount,updated_at=now()
       where user_id=w.user_id and balance_hwc-reserved_hwc-staked_hwc>=w.amount;
    elsif w.asset='AFN' then
     update public.wallets
       set reserved_afn=reserved_afn+w.amount,updated_at=now()
       where user_id=w.user_id and balance_afn-reserved_afn-staked_afn>=w.amount;
    else
     raise exception 'Unsupported withdrawal asset.';
    end if;
    if not found then raise exception 'Insufficient available balance to re-approve this request.'; end if;
    if w.asset='USD' then update public.withdrawal_requests set balance_debited_at=now() where id=p_request_id; end if;
   else
    raise exception 'This request cannot be approved again.';
   end if;

   update public.withdrawal_requests
    set status='approved',admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now(),
        approved_at=coalesce(approved_at,now())
    where id=p_request_id;

  else
   if w.status<>'pending' then
    raise exception 'Only pending withdrawal requests can be rejected.';
   end if;
   if w.asset='USD' and w.balance_debited_at is not null then
    update public.wallets set balance_usd=balance_usd+w.amount,updated_at=now() where user_id=w.user_id;
   elsif w.asset='HDC' then
    update public.wallets set reserved_hwc=reserved_hwc-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_hwc>=w.amount;
   elsif w.asset='USD' then
    update public.wallets set reserved_usd=reserved_usd-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_usd>=w.amount;
   elsif w.asset='AFN' then
    update public.wallets set reserved_afn=reserved_afn-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_afn>=w.amount;
   else
    raise exception 'Unsupported withdrawal asset.';
   end if;
   if not found then raise exception 'Reserved balance could not be released.'; end if;
   update public.withdrawal_requests
    set status='rejected',admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now(),rejected_at=now(),balance_debited_at=case when w.asset='USD' then null else balance_debited_at end
    where id=p_request_id;
  end if;

  insert into public.notifications(user_id,title,body,notification_type)
  values(w.user_id,
   case when p_decision='approved' then 'Withdrawal request approved' else 'Withdrawal request rejected' end,
   case when p_decision='approved' then
    'Your withdrawal request was approved for manual payout. It is not complete until its transaction hash is recorded.'
   else coalesce(nullif(trim(p_admin_note),''),case when w.asset='USD' then 'Your withdrawal request was rejected and the deducted amount was refunded to your balance.' else 'Your withdrawal request was rejected and reserved funds were released.' end) end,
   'withdrawal');

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(u,w.user_id,
   case when p_decision='rejected' then 'withdrawal_rejected'
        when w.status='rejected' then 'withdrawal_reapproved'
        else 'withdrawal_accepted' end,
   jsonb_build_object('request_id',w.id,'asset',w.asset,'amount',w.amount,'network',w.network,
    'destination',w.destination,'admin_note',p_admin_note,'previous_status',w.status));

 else
  raise exception 'Unknown request type.';
 end if;
 return jsonb_build_object('success',true,'status',p_decision);
end
$function$;

CREATE OR REPLACE FUNCTION private.hwc_admin_complete_withdrawal(p_request_id uuid, p_tx_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE u uuid:=auth.uid(); w public.withdrawal_requests%rowtype; BEGIN
 IF u IS NULL OR NOT public.admin_mgmt_has_permission('withdraw_management') THEN RAISE EXCEPTION 'Withdraw Management permission required.' USING errcode='42501'; END IF;
 IF p_tx_hash IS NULL OR length(trim(p_tx_hash)) NOT BETWEEN 5 AND 160 THEN RAISE EXCEPTION 'Enter the transaction hash or payout reference.'; END IF;
 SELECT * INTO w FROM public.withdrawal_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Withdrawal request not found.'; END IF;
 IF w.status<>'approved' THEN RAISE EXCEPTION 'Accept the request before completing it.'; END IF;
 IF upper(coalesce(w.network,''))='BEP20' AND trim(p_tx_hash)!~'^0x[a-fA-F0-9]{64}$' THEN RAISE EXCEPTION 'BEP20 transaction hash must be 0x followed by 64 hexadecimal characters.'; END IF;
 IF upper(coalesce(w.network,'')) NOT IN('BEP20','ACCOUNT PAY','BINANCE_UID') THEN RAISE EXCEPTION 'Unsupported payout network.'; END IF;
 IF w.balance_debited_at IS NULL THEN
  IF w.asset='HDC' THEN UPDATE public.wallets SET balance_hwc=balance_hwc-w.amount,reserved_hwc=reserved_hwc-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_hwc>=w.amount AND reserved_hwc>=w.amount;
  ELSIF w.asset='USD' THEN UPDATE public.wallets SET balance_usd=balance_usd-w.amount,reserved_usd=reserved_usd-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_usd>=w.amount AND reserved_usd>=w.amount;
  ELSE UPDATE public.wallets SET balance_afn=balance_afn-w.amount,reserved_afn=reserved_afn-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_afn>=w.amount AND reserved_afn>=w.amount; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet reservation could not be reconciled.'; END IF;
 END IF;
 UPDATE public.withdrawal_requests SET status='completed',tx_hash=trim(p_tx_hash),completed_by=u,completed_at=now() WHERE id=p_request_id;
 INSERT INTO public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
 VALUES(w.user_id,w.asset,-w.amount,'withdrawal','completed',CASE WHEN upper(coalesce(w.network,''))='BINANCE_UID' THEN 'Binance UID withdrawal completed' ELSE 'Withdrawal completed' END,w.id::text,u);
 INSERT INTO public.notifications(user_id,title,body,notification_type) VALUES(w.user_id,'Withdrawal completed',
 'Your withdrawal was completed after the payout reference was recorded: '||trim(p_tx_hash),'withdrawal');
 INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 VALUES(u,w.user_id,'withdrawal_completed',jsonb_build_object('request_id',w.id,'asset',w.asset,'amount',w.amount,'fee_amount',w.fee_amount,'net_amount',w.net_amount,'network',w.network,'destination',w.destination,'tx_hash',trim(p_tx_hash)));
 RETURN jsonb_build_object('success',true,'status','completed','tx_hash',trim(p_tx_hash));
END; $function$


CREATE OR REPLACE FUNCTION private.hwc_admin_update_binance_uid_withdrawal_policy(p_fee_percent numeric, p_no_fee boolean, p_min_amount numeric, p_no_minimum boolean, p_max_amount numeric, p_no_maximum boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE u uuid:=auth.uid();

REVOKE ALL ON FUNCTION private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION private.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION private.hwc_review_financial_request(text,uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_review_financial_request(text,uuid,text,text) TO authenticated;
REVOKE ALL ON FUNCTION private.hwc_admin_complete_withdrawal(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.hwc_admin_complete_withdrawal(uuid,text) TO authenticated;
