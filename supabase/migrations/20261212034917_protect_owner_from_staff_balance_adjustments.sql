CREATE OR REPLACE FUNCTION public.admin_adjust_user_balance(
  p_user_id uuid, p_asset text, p_direction text, p_amount numeric, p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_mgmt_has_permission('balance_management') THEN
    RAISE EXCEPTION 'Administrator access required.' USING errcode='42501';
  END IF;

  IF p_user_id = public.hwc_get_hewad_owner_user_id() AND NOT public.is_hewad_owner() THEN
    RAISE EXCEPTION 'Only the Super Admin can adjust the owner balance.' USING errcode='42501';
  END IF;

  RETURN private.admin_adjust_user_balance(p_user_id,p_asset,p_direction,p_amount,p_note);
END;
$function$;

CREATE OR REPLACE FUNCTION private.admin_adjust_user_balance(
  p_user_id uuid, p_asset text, p_direction text, p_amount numeric, p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_admin uuid := (SELECT auth.uid());
  v_amount numeric(30,8);
  v_before numeric(30,8);
  v_after numeric(30,8);
  v_adjustment_id uuid := gen_random_uuid();
  v_tx_id uuid := gen_random_uuid();
  v_note text := nullif(left(btrim(coalesce(p_note,'')),500),'');
BEGIN
  IF v_admin IS NULL OR NOT public.admin_mgmt_has_permission('balance_management') THEN
    RAISE EXCEPTION 'Administrator access required.' USING errcode='42501';
  END IF;
  IF p_user_id = public.hwc_get_hewad_owner_user_id() AND NOT public.is_hewad_owner() THEN
    RAISE EXCEPTION 'Only the Super Admin can adjust the owner balance.' USING errcode='42501';
  END IF;
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'Select a valid user.'; END IF;
  IF p_asset NOT IN ('USDT','HDC','AFN') THEN RAISE EXCEPTION 'Unsupported asset.'; END IF;
  IF p_direction NOT IN ('add','subtract') THEN RAISE EXCEPTION 'Choose add or subtract.'; END IF;
  IF p_amount IS NULL OR p_amount<=0 THEN RAISE EXCEPTION 'Enter a valid amount greater than zero.'; END IF;
  IF v_note IS NULL THEN RAISE EXCEPTION 'An audit note/reason is required.'; END IF;

  v_amount := round(p_amount,8);
  IF v_amount<=0 THEN RAISE EXCEPTION 'Amount is too small.'; END IF;

  INSERT INTO public.wallets(user_id) VALUES(p_user_id) ON CONFLICT(user_id) DO NOTHING;
  SELECT CASE p_asset WHEN 'HDC' THEN balance_hwc WHEN 'USDT' THEN balance_usd WHEN 'AFN' THEN balance_afn END
    INTO v_before
  FROM public.wallets WHERE user_id=p_user_id FOR UPDATE;

  IF p_direction='subtract' THEN
    IF p_asset='HDC' AND (v_before - coalesce((SELECT reserved_hwc FROM public.wallets WHERE user_id=p_user_id),0)) < v_amount THEN
      RAISE EXCEPTION 'Insufficient available HDC balance; reserved/staked amounts cannot be removed.';
    ELSIF p_asset='USDT' AND (v_before - coalesce((SELECT reserved_usd FROM public.wallets WHERE user_id=p_user_id),0)) < v_amount THEN
      RAISE EXCEPTION 'Insufficient available USDT balance; reserved/staked amounts cannot be removed.';
    ELSIF p_asset='AFN' AND (v_before - coalesce((SELECT reserved_afn FROM public.wallets WHERE user_id=p_user_id),0)) < v_amount THEN
      RAISE EXCEPTION 'Insufficient available AFN balance; reserved/staked amounts cannot be removed.';
    END IF;
  END IF;

  v_after := CASE WHEN p_direction='add' THEN v_before+v_amount ELSE v_before-v_amount END;
  UPDATE public.wallets SET
    balance_hwc = CASE WHEN p_asset='HDC' THEN v_after ELSE balance_hwc END,
    balance_usd = CASE WHEN p_asset='USDT' THEN v_after ELSE balance_usd END,
    balance_afn = CASE WHEN p_asset='AFN' THEN v_after ELSE balance_afn END,
    updated_at=now()
  WHERE user_id=p_user_id;

  INSERT INTO public.wallet_transactions
    (id,user_id,asset,amount,transaction_type,status,description,reference,created_by)
  VALUES
    (v_tx_id,p_user_id,CASE WHEN p_asset='USDT' THEN 'USD' ELSE p_asset END,
     CASE WHEN p_direction='add' THEN v_amount ELSE -v_amount END,
     'adjustment','completed',
     'Admin balance '||p_direction||': '||v_note,
     v_adjustment_id::text,v_admin);

  INSERT INTO private.admin_balance_adjustments
    (id,user_id,admin_id,asset,direction,amount,balance_before,balance_after,note)
  VALUES
    (v_adjustment_id,p_user_id,v_admin,p_asset,p_direction,v_amount,v_before,v_after,v_note);

  INSERT INTO public.notifications(user_id,title,body,notification_type)
  VALUES(
    p_user_id,
    CASE WHEN p_direction='add' THEN 'Balance added to your account' ELSE 'Balance deducted from your account' END,
    to_char(v_amount,'FM999999999999990D99999999')||' '||p_asset||
      CASE WHEN p_direction='add' THEN ' was added to your balance. Reason: ' ELSE ' was deducted from your balance. Reason: ' END||v_note,
    CASE WHEN p_direction='add' THEN 'balance_added' ELSE 'balance_deducted' END
  );

  RETURN jsonb_build_object(
    'success',true,'adjustment_id',v_adjustment_id,'transaction_id',v_tx_id,
    'balance_before',v_before,'balance_after',v_after,'asset',p_asset,
    'direction',p_direction,'amount',v_amount
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(
  p_user_id uuid, p_asset text, p_amount numeric, p_description text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NOT public.admin_mgmt_has_permission('balance_management') THEN
    RAISE EXCEPTION 'Administrator access required.';
  END IF;

  IF p_user_id = public.hwc_get_hewad_owner_user_id() AND NOT public.is_hewad_owner() THEN
    RAISE EXCEPTION 'Only the Super Admin can adjust the owner balance.' USING errcode='42501';
  END IF;

  IF p_asset NOT IN ('HDC','USD','AFN') OR p_amount=0 THEN
    RAISE EXCEPTION 'Invalid wallet adjustment.';
  END IF;

  INSERT INTO public.wallets(user_id) VALUES(p_user_id) ON CONFLICT(user_id) DO NOTHING;
  IF p_asset='HDC' THEN
    UPDATE public.wallets SET balance_hwc=balance_hwc+p_amount,updated_at=now() WHERE user_id=p_user_id;
  ELSIF p_asset='USD' THEN
    UPDATE public.wallets SET balance_usd=balance_usd+p_amount,updated_at=now() WHERE user_id=p_user_id;
  ELSE
    UPDATE public.wallets SET balance_afn=balance_afn+p_amount,updated_at=now() WHERE user_id=p_user_id;
  END IF;

  INSERT INTO public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,created_by)
  VALUES(p_user_id,p_asset,p_amount,'adjustment','completed',coalesce(p_description,'Admin wallet adjustment'),(SELECT auth.uid()));
END;
$function$;
