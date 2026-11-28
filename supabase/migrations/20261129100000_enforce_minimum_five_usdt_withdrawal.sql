-- HEWAD COIN: enforce the public minimum withdrawal of 5 USDT at database level.
-- Admin-configured minimums above 5 USDT remain in force; disabling the admin minimum
-- never disables the platform-wide 5 USDT floor.
CREATE OR REPLACE FUNCTION private.hwc_create_withdrawal_request(
  p_asset text,
  p_amount numeric,
  p_withdrawal_method text,
  p_destination text,
  p_request_key uuid DEFAULT NULL::uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  u uuid := (SELECT auth.uid());
  kyc text;
  st text;
  rid uuid;
  used numeric := 0;
  fee_rate numeric := 0;
  fee numeric := 0;
  net numeric := 0;
  mn numeric := 0;
  mx numeric := 0;
  nofee boolean := false;
  nomin boolean := true;
  nomax boolean := true;
  amt numeric;
  required_min numeric := 5;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF upper(coalesce(p_asset,'')) NOT IN ('USD','USDT') THEN
    RAISE EXCEPTION 'Only USDT withdrawals are currently available on BEP20.';
  END IF;

  IF p_request_key IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(u::text||':'||p_request_key::text,0));
    SELECT id INTO rid FROM public.withdrawal_requests
      WHERE user_id=u AND request_key=p_request_key;
    IF rid IS NOT NULL THEN RETURN rid; END IF;
  END IF;

  IF p_amount IS NULL OR p_amount<=0 THEN RAISE EXCEPTION 'Enter a valid amount.'; END IF;
  IF upper(coalesce(trim(p_withdrawal_method),''))<>'BEP20' THEN
    RAISE EXCEPTION 'Only BEP20 network is supported.';
  END IF;
  IF p_destination IS NULL OR trim(p_destination)!~'^0x[a-fA-F0-9]{40}$' THEN
    RAISE EXCEPTION 'Enter a valid BEP20 wallet address.';
  END IF;

  SELECT kyc_status,account_status INTO kyc,st FROM public.profiles WHERE id=u;
  IF st IS DISTINCT FROM 'active' THEN RAISE EXCEPTION 'Your account must be active to withdraw.'; END IF;
  IF kyc IS DISTINCT FROM 'approved' THEN RAISE EXCEPTION 'KYC verification must be approved before withdrawal.'; END IF;

  SELECT fee_rate,no_fee,min_amount,no_minimum,max_24h_amount,no_maximum
    INTO fee_rate,nofee,mn,nomin,mx,nomax
    FROM public.withdrawal_policy_settings WHERE asset='USD';
  IF NOT FOUND THEN RAISE EXCEPTION 'Withdrawal settings unavailable.'; END IF;

  required_min := greatest(5, CASE WHEN nomin THEN 0 ELSE mn END);
  amt := round(p_amount,8);
  IF amt<required_min THEN RAISE EXCEPTION 'Minimum withdrawal is % USDT.',required_min; END IF;
  IF NOT nomax AND mx>0 AND amt>mx THEN
    RAISE EXCEPTION 'Maximum withdrawal per request is % USDT.',mx;
  END IF;

  PERFORM 1 FROM public.wallets WHERE user_id=u FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found.'; END IF;

  SELECT coalesce(sum(amount),0) INTO used
    FROM public.withdrawal_requests
    WHERE user_id=u AND asset='USD'
      AND created_at>=now()-interval '24 hours'
      AND status IN ('pending','approved','completed');
  IF NOT nomax AND mx>0 AND used+amt>mx THEN
    RAISE EXCEPTION 'Rolling 24-hour limit exceeded. Remaining: % USDT.',greatest(0,mx-used);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.wallets
    WHERE user_id=u AND balance_usd-reserved_usd-staked_usd>=amt
  ) THEN RAISE EXCEPTION 'Insufficient available USDT balance.'; END IF;

  fee := CASE WHEN nofee THEN 0 ELSE round(amt*fee_rate,8) END;
  net := round(amt-fee,8);
  UPDATE public.wallets
    SET reserved_usd=reserved_usd+amt,updated_at=now()
    WHERE user_id=u;

  INSERT INTO public.withdrawal_requests(
    user_id,asset,amount,withdrawal_method,destination,network,
    fee_rate,fee_amount,net_amount,request_key
  )
  VALUES(
    u,'USD',amt,'BEP20',trim(p_destination),'BEP20',
    CASE WHEN nofee THEN 0 ELSE fee_rate END,fee,net,p_request_key
  )
  RETURNING id INTO rid;

  INSERT INTO public.notifications(user_id,title,body,notification_type)
  VALUES(
    u,'Withdrawal request submitted',
    'Your BEP20 USDT withdrawal request has been sent for administrator review.',
    'withdrawal'
  );
  RETURN rid;
END
$function$;

REVOKE ALL ON FUNCTION private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION private.hwc_create_withdrawal_request(text,numeric,text,text,uuid) TO authenticated;
