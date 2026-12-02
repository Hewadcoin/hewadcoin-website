-- Binance UID withdrawals: separate policy, secure request creation, and admin payout support.
ALTER TABLE public.withdrawal_requests
  ADD COLUMN IF NOT EXISTS binance_account_name text,
  ADD COLUMN IF NOT EXISTS binance_uid text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.withdrawal_requests'::regclass
      AND conname='withdrawal_requests_binance_details_check'
  ) THEN
    ALTER TABLE public.withdrawal_requests
      ADD CONSTRAINT withdrawal_requests_binance_details_check
      CHECK (
        upper(coalesce(withdrawal_method,'')) <> 'BINANCE_UID'
        OR (
          binance_account_name IS NOT NULL
          AND length(trim(binance_account_name)) BETWEEN 2 AND 80
          AND binance_uid IS NOT NULL
          AND binance_uid ~ '^[0-9]{5,20}$'
        )
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS private.binance_uid_withdrawal_policy (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  fee_rate numeric NOT NULL DEFAULT 0 CHECK (fee_rate >= 0 AND fee_rate <= 1),
  no_fee boolean NOT NULL DEFAULT true,
  min_amount numeric NOT NULL DEFAULT 0 CHECK (min_amount >= 0),
  no_minimum boolean NOT NULL DEFAULT true,
  max_amount numeric NOT NULL DEFAULT 0 CHECK (max_amount >= 0),
  no_maximum boolean NOT NULL DEFAULT true,
  updated_by uuid NULL REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO private.binance_uid_withdrawal_policy(id) VALUES (true) ON CONFLICT (id) DO NOTHING;
REVOKE ALL ON TABLE private.binance_uid_withdrawal_policy FROM PUBLIC, anon, authenticated;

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
 IF w.asset='HDC' THEN UPDATE public.wallets SET balance_hwc=balance_hwc-w.amount,reserved_hwc=reserved_hwc-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_hwc>=w.amount AND reserved_hwc>=w.amount;
 ELSIF w.asset='USD' THEN UPDATE public.wallets SET balance_usd=balance_usd-w.amount,reserved_usd=reserved_usd-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_usd>=w.amount AND reserved_usd>=w.amount;
 ELSE UPDATE public.wallets SET balance_afn=balance_afn-w.amount,reserved_afn=reserved_afn-w.amount,updated_at=now() WHERE user_id=w.user_id AND balance_afn>=w.amount AND reserved_afn>=w.amount; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'Wallet reservation could not be reconciled.'; END IF;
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
AS $function$ DECLARE u uuid:=auth.uid(); BEGIN
 IF u IS NULL OR NOT public.admin_mgmt_has_permission('withdraw_management') THEN RAISE EXCEPTION 'Withdraw Management permission required.' USING errcode='42501'; END IF;
 IF p_fee_percent IS NULL OR p_fee_percent<0 OR p_fee_percent>100 THEN RAISE EXCEPTION 'Fee must be between 0%% and 100%%.'; END IF;
 IF p_min_amount IS NULL OR p_min_amount<0 OR p_max_amount IS NULL OR p_max_amount<0 THEN RAISE EXCEPTION 'Limits cannot be negative.'; END IF;
 IF NOT coalesce(p_no_minimum,false) AND p_min_amount<=0 THEN RAISE EXCEPTION 'Set a positive minimum or turn off Minimum Withdrawal.'; END IF;
 IF NOT coalesce(p_no_maximum,false) AND p_max_amount<=0 THEN RAISE EXCEPTION 'Set a positive maximum or turn off Maximum Withdrawal.'; END IF;
 IF NOT coalesce(p_no_minimum,false) AND NOT coalesce(p_no_maximum,false) AND p_min_amount>p_max_amount THEN RAISE EXCEPTION 'Minimum cannot exceed maximum.'; END IF;
 INSERT INTO private.binance_uid_withdrawal_policy(id,fee_rate,no_fee,min_amount,no_minimum,max_amount,no_maximum,updated_by,updated_at)
 VALUES(true,p_fee_percent/100,coalesce(p_no_fee,false),p_min_amount,coalesce(p_no_minimum,false),p_max_amount,coalesce(p_no_maximum,false),u,now())
 ON CONFLICT(id) DO UPDATE SET fee_rate=excluded.fee_rate,no_fee=excluded.no_fee,min_amount=excluded.min_amount,no_minimum=excluded.no_minimum,
 max_amount=excluded.max_amount,no_maximum=excluded.no_maximum,updated_by=u,updated_at=now();
 INSERT INTO public.admin_audit_logs(actor_user_id,action,details) VALUES(u,'binance_uid_withdrawal_policy_updated',
 jsonb_build_object('fee_percent',p_fee_percent,'fee_enabled',not p_no_fee,'min_amount',p_min_amount,'minimum_enabled',not p_no_minimum,'max_amount',p_max_amount,'maximum_enabled',not p_no_maximum));
 RETURN private.hwc_get_binance_uid_withdrawal_policy();
END; $function$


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
 IF amt < (CASE WHEN nomin THEN 0.00000001 ELSE greatest(0.00000001,mn) END) THEN
  RAISE EXCEPTION 'Minimum Binance UID withdrawal is % USDT.',CASE WHEN nomin THEN 0.00000001 ELSE mn END;
 END IF;
 IF NOT nomax AND mx>0 AND amt>mx THEN RAISE EXCEPTION 'Maximum Binance UID withdrawal is % USDT.',mx; END IF;
 PERFORM 1 FROM public.wallets wa WHERE wa.user_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.wallets wa WHERE wa.user_id=u AND wa.balance_usd-wa.reserved_usd-wa.staked_usd>=amt) THEN RAISE EXCEPTION 'Insufficient available USDT balance.'; END IF;
 fee:=CASE WHEN nofee THEN 0 ELSE round(amt*fee_rate,8) END; net:=round(amt-fee,8);
 IF net<=0 THEN RAISE EXCEPTION 'Net payout must be greater than zero.'; END IF;
 UPDATE public.wallets SET reserved_usd=reserved_usd+amt,updated_at=now() WHERE user_id=u;
 INSERT INTO public.withdrawal_requests(user_id,asset,amount,withdrawal_method,destination,network,fee_rate,fee_amount,net_amount,request_key,binance_account_name,binance_uid)
 VALUES(u,'USD',amt,'BINANCE_UID',trim(p_binance_uid),'BINANCE_UID',CASE WHEN nofee THEN 0 ELSE fee_rate END,fee,net,p_request_key,trim(p_account_name),trim(p_binance_uid))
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
AS $function$ DECLARE s private.binance_uid_withdrawal_policy%rowtype; BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING errcode='42501'; END IF;
 SELECT * INTO s FROM private.binance_uid_withdrawal_policy WHERE id=true;
 IF NOT FOUND THEN RAISE EXCEPTION 'Binance UID withdrawal settings unavailable.'; END IF;
 RETURN jsonb_build_object('asset','USD','method','BINANCE_UID','fee_percent',s.fee_rate*100,'no_fee',s.no_fee,
 'min_amount',s.min_amount,'no_minimum',s.no_minimum,'max_amount',s.max_amount,'no_maximum',s.no_maximum,'updated_at',s.updated_at);
END; $function$


CREATE OR REPLACE FUNCTION public.hwc_admin_update_binance_uid_withdrawal_policy(p_fee_percent numeric, p_no_fee boolean, p_min_amount numeric, p_no_minimum boolean, p_max_amount numeric, p_no_maximum boolean)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT private.hwc_admin_update_binance_uid_withdrawal_policy(p_fee_percent,p_no_fee,p_min_amount,p_no_minimum,p_max_amount,p_no_maximum); $function$


CREATE OR REPLACE FUNCTION public.hwc_create_binance_uid_withdrawal_request(p_amount numeric, p_account_name text, p_binance_uid text, p_request_key uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 IF public.hwc_site_feature_state('dashboard.withdraw') IS DISTINCT FROM 'on'
    OR public.hwc_site_feature_state('site.wallet.withdraw') IS DISTINCT FROM 'on'
    OR public.hwc_site_feature_state('site.wallet.withdraw.usdt') IS DISTINCT FROM 'on' THEN
  RAISE EXCEPTION 'Binance UID withdrawal is temporarily unavailable.' USING errcode='55000';
 END IF;
 RETURN private.hwc_create_binance_uid_withdrawal_request(p_amount,p_account_name,p_binance_uid,p_request_key);
END
$function$


CREATE OR REPLACE FUNCTION public.hwc_get_binance_uid_withdrawal_policy()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT private.hwc_get_binance_uid_withdrawal_policy(); $function$


REVOKE ALL ON FUNCTION private.hwc_get_binance_uid_withdrawal_policy() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.hwc_admin_update_binance_uid_withdrawal_policy(numeric,boolean,numeric,boolean,numeric,boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.hwc_admin_complete_withdrawal(uuid,text) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.hwc_get_binance_uid_withdrawal_policy() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_get_binance_uid_withdrawal_policy() TO authenticated;
REVOKE ALL ON FUNCTION public.hwc_admin_update_binance_uid_withdrawal_policy(numeric,boolean,numeric,boolean,numeric,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_admin_update_binance_uid_withdrawal_policy(numeric,boolean,numeric,boolean,numeric,boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_create_binance_uid_withdrawal_request(numeric,text,text,uuid) TO authenticated;
