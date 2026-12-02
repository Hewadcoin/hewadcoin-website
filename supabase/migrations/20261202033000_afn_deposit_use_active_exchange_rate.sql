-- AFN deposit requests must use the same active HDC/AFN rate configured in Rate Control.
CREATE OR REPLACE FUNCTION public.hwc_afn_hdc_deposit_submit(
  p_request_id uuid,
  p_amount_afn numeric,
  p_transaction_id text,
  p_receipt_path text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user uuid := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_rate numeric(20,8);
  v_amount numeric(18,2);
  v_fee numeric(18,2) := 0;
  v_net numeric(18,2);
  v_hdc numeric(28,8);
  v_tx text;
BEGIN
  IF public.hwc_site_feature_state('dashboard.deposit') IS DISTINCT FROM 'on'
     OR public.hwc_site_feature_state('site.wallet.deposit.afn') IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'AFN Deposit is temporarily unavailable.' USING errcode='55000';
  END IF;
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  IF p_request_id IS NULL THEN RAISE EXCEPTION 'Invalid deposit request.'; END IF;
  IF p_amount_afn IS NULL OR p_amount_afn <= 0 OR p_amount_afn > 1000000000 THEN
    RAISE EXCEPTION 'Enter a valid AFN amount.';
  END IF;
  v_amount := round(p_amount_afn,2);
  IF v_amount <= 0 THEN RAISE EXCEPTION 'Enter a valid AFN amount.'; END IF;
  v_tx := nullif(left(trim(coalesce(p_transaction_id,'')),120),'');
  IF p_transaction_id IS NOT NULL AND length(trim(p_transaction_id)) > 120 THEN
    RAISE EXCEPTION 'Transaction ID is too long.';
  END IF;
  IF p_receipt_path IS NULL
    OR p_receipt_path !~ ('^' || v_user::text || '/' || p_request_id::text || '\\.(jpg|jpeg|png|webp)$') THEN
    RAISE EXCEPTION 'Upload a valid payment screenshot first.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects o
    WHERE o.bucket_id='afn-hdc-deposit-proofs' AND o.name=p_receipt_path
  ) THEN
    RAISE EXCEPTION 'Payment screenshot was not uploaded.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id=v_user;
  IF NOT FOUND OR v_profile.kyc_status <> 'approved' OR v_profile.account_status <> 'active' THEN
    RAISE EXCEPTION 'An active account with approved KYC is required for AFN deposits.';
  END IF;

  SELECT er.rate INTO v_rate
  FROM public.exchange_rates er
  WHERE er.base_asset='HDC' AND er.quote_asset='AFN' AND er.active=true
  ORDER BY er.updated_at DESC
  LIMIT 1;
  IF v_rate IS NULL OR v_rate <= 0 THEN
    RAISE EXCEPTION 'The HDC/AFN exchange rate is not configured.';
  END IF;

  v_net := round(v_amount - v_fee,2);
  v_hdc := round(v_net / v_rate,8);
  IF v_hdc <= 0 THEN RAISE EXCEPTION 'The calculated HDC amount is too small.'; END IF;

  INSERT INTO public.afn_hdc_deposit_requests(
    id,user_id,amount_afn,fee_afn,net_amount_afn,hdc_rate_afn,hdc_amount,
    payment_method,recipient_number,transaction_id,receipt_path,status
  ) VALUES (
    p_request_id,v_user,v_amount,v_fee,v_net,v_rate,v_hdc,
    'HesabPay','0766484932',v_tx,p_receipt_path,'pending'
  );

  INSERT INTO public.notifications(user_id,title,body,notification_type)
  VALUES (
    v_user,
    'AFN deposit request submitted',
    'Your HesabPay payment receipt was submitted. Your HDC will be credited after administrator approval.',
    'deposit'
  );
  RETURN jsonb_build_object(
    'success',true,
    'request_id',p_request_id,
    'amount_afn',v_amount,
    'fee_afn',v_fee,
    'net_amount_afn',v_net,
    'hdc_rate_afn',v_rate,
    'hdc_amount',v_hdc,
    'status','pending'
  );
END
$function$;

REVOKE ALL ON FUNCTION public.hwc_afn_hdc_deposit_submit(uuid,numeric,text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.hwc_afn_hdc_deposit_submit(uuid,numeric,text,text) TO authenticated;
