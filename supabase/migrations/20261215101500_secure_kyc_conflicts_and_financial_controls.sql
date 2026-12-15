-- Security hardening for financial actions and duplicate KYC attempts.
-- No external transfers, payouts, deposits, or staking transactions are executed.
-- Historical AFN ledger sign/precision errors and small ledger-backed rounding
-- deltas are corrected below and recorded in a private audit table.

-- Conversion must enforce the same server-side KYC and feature controls as the UI.
DO $migration$
DECLARE
  v_def text;
  v_old text := '  if v_uid is null then raise exception ''Authentication required.''; end if;';
  v_new text;
BEGIN
  v_def := pg_get_functiondef('private.hwc_convert_assets(text,text,numeric)'::regprocedure);
  v_new := v_old || E'\n  if public.hwc_site_feature_state(''dashboard.convert'') is distinct from ''on'' then\n    raise exception ''Asset conversion is temporarily unavailable.'' using errcode = ''55000'';\n  end if;\n  if not exists (select 1 from public.profiles p where p.id = v_uid and p.account_status = ''active'' and p.kyc_status = ''approved'') then\n    raise exception ''An active account with approved KYC is required for asset conversion.'' using errcode = ''42501'';\n  end if;';
  IF position(v_old in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not locate the authentication guard in private.hwc_convert_assets.';
  END IF;
  v_def := replace(v_def, v_old, v_new);
  IF position('hwc_site_feature_state(''dashboard.convert'')' in v_def) = 0
     OR position('kyc_status = ''approved''' in v_def) = 0 THEN
    RAISE EXCEPTION 'Conversion KYC/feature guards were not installed.';
  END IF;
  EXECUTE v_def;
END;
$migration$;

-- Route legacy admin wallet adjustments through the audited, available-balance-safe RPC.
CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(
  p_user_id uuid,
  p_asset text,
  p_amount numeric,
  p_description text
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_asset text;
  v_direction text;
  v_note text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Administrator access required.' USING errcode = '42501';
  END IF;
  IF p_user_id IS NULL OR p_amount IS NULL OR p_amount = 0 THEN
    RAISE EXCEPTION 'Enter a valid user and non-zero adjustment amount.';
  END IF;
  v_asset := CASE upper(coalesce(p_asset, ''))
    WHEN 'USD' THEN 'USDT'
    ELSE upper(coalesce(p_asset, ''))
  END;
  IF v_asset NOT IN ('HDC', 'USDT', 'AFN') THEN
    RAISE EXCEPTION 'Unsupported wallet asset.';
  END IF;
  v_direction := CASE WHEN p_amount > 0 THEN 'add' ELSE 'subtract' END;
  v_note := nullif(left(btrim(coalesce(p_description, '')), 500), '');
  PERFORM public.admin_adjust_user_balance(
    p_user_id,
    v_asset,
    v_direction,
    abs(p_amount),
    coalesce(v_note, 'Legacy admin wallet adjustment')
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_adjust_wallet(uuid,text,numeric,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(uuid,text,numeric,text) TO authenticated;

-- The V14 client uses the idempotent hdc_send_hewad_v2 endpoint.
-- Disable the legacy non-idempotent endpoint so retries cannot double-send.
REVOKE ALL ON FUNCTION public.hdc_send_hewad(text,numeric,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION hewad_api.hdc_send_hewad(text,numeric,text) FROM PUBLIC, anon, authenticated;

-- Store duplicate-document attempts in a private table so an attempted second
-- account is blocked, the member is notified, and KYC administrators can review it.
CREATE TABLE IF NOT EXISTS private.kyc_identity_conflict_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempted_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  existing_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  applicant_first_name text NOT NULL,
  applicant_last_name text NOT NULL,
  document_type text NOT NULL CHECK (document_type IN ('National ID / Tazkira', 'Passport')),
  document_number text NOT NULL,
  document_paths jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(document_paths) = 'object'),
  existing_first_name text NOT NULL,
  existing_last_name text NOT NULL,
  existing_status text NOT NULL CHECK (existing_status IN ('pending', 'approved', 'rejected')),
  existing_submitted_at timestamptz NOT NULL,
  existing_reviewed_at timestamptz,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz
);

ALTER TABLE private.kyc_identity_conflict_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.kyc_identity_conflict_reports FROM PUBLIC, anon, authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS kyc_identity_conflict_open_uidx
ON private.kyc_identity_conflict_reports (
  attempted_user_id,
  upper(regexp_replace(btrim(document_number), '[^[:alnum:]]+', '', 'g'))
)
WHERE status = 'open';

CREATE OR REPLACE FUNCTION public.hwc_report_duplicate_kyc_attempt(
  p_document_type text,
  p_document_number text,
  p_first_name text,
  p_last_name text,
  p_document_paths jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_normalized text;
  v_existing public.kyc_applications%rowtype;
  v_report_id uuid;
  v_path text;
  v_is_new boolean := false;
  v_paths jsonb := coalesce(p_document_paths, '{}'::jsonb);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING errcode = '42501';
  END IF;
  IF p_document_type IS NULL OR p_document_type NOT IN ('National ID / Tazkira', 'Passport') THEN
    RAISE EXCEPTION 'Unsupported identity document type.';
  END IF;
  v_normalized := upper(regexp_replace(btrim(coalesce(p_document_number, '')), '[^[:alnum:]]+', '', 'g'));
  IF length(v_normalized) < 4 OR length(v_normalized) > 100 THEN
    RAISE EXCEPTION 'Enter a valid identity document number.';
  END IF;
  IF jsonb_typeof(v_paths) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Invalid KYC document references.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_object_keys(v_paths) AS keys(key_name)
    WHERE key_name NOT IN ('front', 'back', 'selfie', 'passport_page')
  ) THEN
    RAISE EXCEPTION 'Invalid KYC document reference type.';
  END IF;
  IF nullif(btrim(coalesce(p_first_name, '')), '') IS NULL
     OR nullif(btrim(coalesce(p_last_name, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Applicant name is required.';
  END IF;
  IF p_document_type = 'National ID / Tazkira'
     AND (NOT (v_paths ? 'front') OR NOT (v_paths ? 'back') OR NOT (v_paths ? 'selfie')) THEN
    RAISE EXCEPTION 'All Tazkira evidence files are required.';
  END IF;
  IF p_document_type = 'Passport'
     AND (NOT (v_paths ? 'passport_page') OR NOT (v_paths ? 'selfie')) THEN
    RAISE EXCEPTION 'All passport evidence files are required.';
  END IF;
  FOR v_path IN SELECT value FROM jsonb_each_text(v_paths) LOOP
    IF v_path IS NULL OR v_path NOT LIKE v_uid::text || '/%' THEN
      RAISE EXCEPTION 'KYC document references must belong to the signed-in account.' USING errcode = '42501';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM storage.objects o
      WHERE o.bucket_id = 'kyc-documents' AND o.name = v_path
    ) THEN
      RAISE EXCEPTION 'A submitted KYC document could not be found.';
    END IF;
  END LOOP;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_normalized, 0));

  SELECT * INTO v_existing
  FROM public.kyc_applications k
  WHERE k.user_id <> v_uid
    AND k.status IN ('pending', 'approved', 'rejected')
    AND upper(regexp_replace(coalesce(k.national_id_number, ''), '[^[:alnum:]]+', '', 'g')) = v_normalized
  ORDER BY (k.status = 'approved') DESC, k.reviewed_at DESC NULLS LAST, k.created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No matching duplicate identity document was found.';
  END IF;

  SELECT r.id INTO v_report_id
  FROM private.kyc_identity_conflict_reports r
  WHERE r.attempted_user_id = v_uid
    AND upper(regexp_replace(btrim(r.document_number), '[^[:alnum:]]+', '', 'g')) = v_normalized
    AND r.status = 'open'
  FOR UPDATE;

  IF v_report_id IS NULL THEN
    INSERT INTO private.kyc_identity_conflict_reports (
      attempted_user_id, existing_user_id, applicant_first_name, applicant_last_name,
      document_type, document_number, document_paths, existing_first_name,
      existing_last_name, existing_status, existing_submitted_at, existing_reviewed_at
    ) VALUES (
      v_uid, v_existing.user_id, left(btrim(coalesce(p_first_name, '')), 120),
      left(btrim(coalesce(p_last_name, '')), 120), p_document_type,
      btrim(p_document_number), v_paths, coalesce(v_existing.first_name, ''),
      coalesce(v_existing.last_name, ''), v_existing.status, v_existing.created_at,
      v_existing.reviewed_at
    )
    RETURNING id INTO v_report_id;
    v_is_new := true;
  ELSE
    UPDATE private.kyc_identity_conflict_reports
    SET existing_user_id = v_existing.user_id,
        applicant_first_name = left(btrim(coalesce(p_first_name, '')), 120),
        applicant_last_name = left(btrim(coalesce(p_last_name, '')), 120),
        document_type = p_document_type,
        document_number = btrim(p_document_number),
        document_paths = v_paths,
        existing_first_name = coalesce(v_existing.first_name, ''),
        existing_last_name = coalesce(v_existing.last_name, ''),
        existing_status = v_existing.status,
        existing_submitted_at = v_existing.created_at,
        existing_reviewed_at = v_existing.reviewed_at
    WHERE id = v_report_id;
  END IF;

  IF v_is_new THEN
    INSERT INTO public.notifications(user_id, title, body, notification_type)
    VALUES (
      v_uid,
      'Duplicate identity document detected',
      'The Tazkira or passport number you submitted is already linked to another HEWAD COIN account. One identity document can verify only one account. Your second verification request was blocked. Contact support if you believe this is an error.',
      'kyc'
    );
  END IF;

  RETURN jsonb_build_object('reported', true, 'report_id', v_report_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.hwc_report_duplicate_kyc_attempt(text,text,text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_report_duplicate_kyc_attempt(text,text,text,text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.hwc_admin_list_kyc_identity_conflicts()
RETURNS TABLE (
  report_id uuid,
  applicant_name text,
  document_type text,
  document_number text,
  existing_user_id uuid,
  existing_name text,
  existing_status text,
  existing_submitted_at timestamptz,
  existing_reviewed_at timestamptz,
  attempted_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_mgmt_has_permission('kyc_management') THEN
    RAISE EXCEPTION 'KYC Management permission required.' USING errcode = '42501';
  END IF;
  RETURN QUERY
  SELECT
    r.id,
    concat_ws(' ', r.applicant_first_name, r.applicant_last_name),
    r.document_type,
    r.document_number,
    r.existing_user_id,
    concat_ws(' ', r.existing_first_name, r.existing_last_name),
    r.existing_status,
    r.existing_submitted_at,
    r.existing_reviewed_at,
    r.created_at
  FROM private.kyc_identity_conflict_reports r
  WHERE r.status = 'open'
  ORDER BY r.created_at DESC
  LIMIT 50;
END;
$function$;

REVOKE ALL ON FUNCTION public.hwc_admin_list_kyc_identity_conflicts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_admin_list_kyc_identity_conflicts() TO authenticated;

CREATE OR REPLACE FUNCTION public.hwc_admin_resolve_kyc_identity_conflict(
  p_report_id uuid,
  p_admin_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_admin uuid := auth.uid();
  v_report private.kyc_identity_conflict_reports%rowtype;
  v_note text := nullif(left(btrim(coalesce(p_admin_note, '')), 1000), '');
BEGIN
  IF v_admin IS NULL OR NOT public.admin_mgmt_has_permission('kyc_management') THEN
    RAISE EXCEPTION 'KYC Management permission required.' USING errcode = '42501';
  END IF;
  IF p_report_id IS NULL OR (p_admin_note IS NOT NULL AND length(p_admin_note) > 1000) THEN
    RAISE EXCEPTION 'Invalid duplicate KYC report review.';
  END IF;
  SELECT * INTO v_report
  FROM private.kyc_identity_conflict_reports
  WHERE id = p_report_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Duplicate KYC report not found.';
  END IF;
  IF v_report.status <> 'open' THEN
    RAISE EXCEPTION 'This duplicate KYC report has already been reviewed.';
  END IF;

  UPDATE private.kyc_identity_conflict_reports
  SET status = 'resolved', admin_note = v_note, reviewed_by = v_admin, reviewed_at = now()
  WHERE id = p_report_id;

  IF v_note IS NOT NULL THEN
    INSERT INTO public.notifications(user_id, title, body, notification_type)
    VALUES (v_report.attempted_user_id, 'Message from HEWAD COIN KYC team', v_note, 'kyc');
  END IF;

  INSERT INTO public.admin_audit_logs(actor_user_id, target_user_id, action, details)
  VALUES (
    v_admin, v_report.attempted_user_id, 'kyc_duplicate_identity_report_reviewed',
    jsonb_build_object(
      'report_id', v_report.id,
      'existing_user_id', v_report.existing_user_id,
      'document_type', v_report.document_type,
      'admin_note_sent', v_note IS NOT NULL
    )
  );

  RETURN jsonb_build_object('success', true, 'status', 'resolved');
END;
$function$;

REVOKE ALL ON FUNCTION public.hwc_admin_resolve_kyc_identity_conflict(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_admin_resolve_kyc_identity_conflict(uuid,text) TO authenticated;


-- Never credit an on-chain deposit if the account's KYC has since been revoked
-- or the account has been suspended. The confirmed sweep remains retryable;
-- the scheduled worker credits it automatically if the account becomes eligible.
DO $migration$
DECLARE
  v_def text;
  v_old_decl text := ' v_request uuid;';
  v_new_decl text := ' v_request uuid;' || E'\n v_kyc_status text;\n v_account_status text;';
  v_old_guard text := E' if v_event.status=''credited'' then\n   return jsonb_build_object(''credited'',true,''duplicate'',true,''amount'',v_event.amount);\n end if;';
  v_new_guard text;
BEGIN
  v_def := pg_get_functiondef('public.hwc_finalize_bsc_usdt_deposit(uuid)'::regprocedure);
  IF position(v_old_decl in v_def) = 0 OR position(v_old_guard in v_def) = 0 THEN
    RAISE EXCEPTION 'Could not locate the BSC deposit finalization guard.';
  END IF;
  v_new_guard := v_old_guard || E'\n select p.kyc_status,p.account_status into v_kyc_status,v_account_status\n from public.profiles p where p.id=v_job.user_id;\n if not found or v_kyc_status is distinct from ''approved'' or v_account_status is distinct from ''active'' then\n   return jsonb_build_object(''credited'',false,''held_for_kyc'',true,''reason'',''KYC approval and an active account are required before wallet credit.'');\n end if;';
  v_def := replace(v_def, v_old_decl, v_new_decl);
  v_def := replace(v_def, v_old_guard, v_new_guard);
  IF position('held_for_kyc' in v_def) = 0 THEN
    RAISE EXCEPTION 'BSC KYC credit hold guard was not installed.';
  END IF;
  EXECUTE v_def;
END;
$migration$;


-- AFN is intentionally stored to two decimal places. Keep the legacy swap
-- endpoint aligned with that precision, enforce KYC/feature controls, and
-- record debits as negative ledger entries.
CREATE OR REPLACE FUNCTION private.hwc_afn_swap(
  p_direction text,
  p_amount numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_settings public.afn_wallet_settings%rowtype;
  v_wallet public.wallets%rowtype;
  v_amount numeric;
  v_fee numeric;
  v_net numeric;
  v_rate numeric;
  v_out numeric;
  v_input_scale integer;
  v_output_scale integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING errcode = '42501';
  END IF;
  IF p_direction NOT IN ('AFN_TO_HDC', 'HDC_TO_AFN') THEN
    RAISE EXCEPTION 'Invalid swap direction.';
  END IF;
  IF public.hwc_site_feature_state('dashboard.afn_wallet') IS DISTINCT FROM 'on'
     OR public.hwc_site_feature_state('site.wallet') IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'AFN Wallet is temporarily unavailable.' USING errcode = '55000';
  END IF;
  IF p_direction = 'AFN_TO_HDC'
     AND public.hwc_site_feature_state('site.wallet.hdc_balance') IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'HDC wallet operations are temporarily unavailable.' USING errcode = '55000';
  END IF;
  IF p_direction = 'HDC_TO_AFN'
     AND public.hwc_site_feature_state('site.wallet.afn_balance') IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'AFN wallet operations are temporarily unavailable.' USING errcode = '55000';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = v_uid AND p.account_status = 'active' AND p.kyc_status = 'approved'
  ) THEN
    RAISE EXCEPTION 'An active account with approved KYC is required for AFN Wallet swaps.' USING errcode = '42501';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 100000000000 THEN
    RAISE EXCEPTION 'Enter a valid amount.';
  END IF;

  v_input_scale := CASE WHEN p_direction = 'AFN_TO_HDC' THEN 2 ELSE 8 END;
  v_output_scale := CASE WHEN p_direction = 'AFN_TO_HDC' THEN 8 ELSE 2 END;
  v_amount := round(p_amount, v_input_scale);
  IF v_amount <= 0 THEN RAISE EXCEPTION 'Enter a valid amount.'; END IF;

  SELECT * INTO v_settings FROM public.afn_wallet_settings WHERE id = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'AFN exchange rate is not configured.'; END IF;
  v_rate := v_settings.usd_to_afn * v_settings.hdc_to_usdt;
  IF v_rate IS NULL OR v_rate <= 0 THEN RAISE EXCEPTION 'AFN exchange rate is invalid.'; END IF;

  v_fee := round(v_amount * 0.01, v_input_scale);
  v_net := round(v_amount - v_fee, v_input_scale);
  IF v_net <= 0 THEN RAISE EXCEPTION 'Amount is too small after the swap fee.'; END IF;
  IF p_direction = 'AFN_TO_HDC' THEN
    v_out := round(v_net / v_rate, v_output_scale);
  ELSE
    v_out := round(v_net * v_rate, v_output_scale);
  END IF;
  IF v_out <= 0 THEN RAISE EXCEPTION 'Converted amount is below the supported precision.'; END IF;

  SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found.'; END IF;

  IF p_direction = 'AFN_TO_HDC' THEN
    IF v_wallet.balance_afn - v_wallet.reserved_afn - v_wallet.staked_afn < v_amount THEN
      RAISE EXCEPTION 'Insufficient available AFN balance.';
    END IF;
    UPDATE public.wallets
    SET balance_afn = balance_afn - v_amount,
        balance_hwc = balance_hwc + v_out,
        updated_at = now()
    WHERE user_id = v_uid;
  ELSE
    IF v_wallet.balance_hwc - v_wallet.reserved_hwc < v_amount THEN
      RAISE EXCEPTION 'Insufficient available HDC balance.';
    END IF;
    UPDATE public.wallets
    SET balance_hwc = balance_hwc - v_amount,
        balance_afn = balance_afn + v_out,
        updated_at = now()
    WHERE user_id = v_uid;
  END IF;

  INSERT INTO public.wallet_transactions(
    user_id, asset, amount, transaction_type, status, description, reference, created_by
  ) VALUES (
    v_uid,
    CASE WHEN p_direction = 'AFN_TO_HDC' THEN 'AFN' ELSE 'HDC' END,
    -v_amount, 'debit', 'completed', 'AFN Wallet swap · gross input',
    gen_random_uuid()::text, v_uid
  ), (
    v_uid,
    CASE WHEN p_direction = 'AFN_TO_HDC' THEN 'HDC' ELSE 'AFN' END,
    v_out, 'credit', 'completed', 'AFN Wallet swap · net output',
    gen_random_uuid()::text, v_uid
  );

  RETURN jsonb_build_object(
    'direction', p_direction,
    'input', v_amount,
    'fee', v_fee,
    'fee_percent', 1,
    'output', v_out,
    'rate_hdc_afn', v_rate
  );
END;
$function$;

-- Private audit trail for deterministic historical ledger corrections.
CREATE TABLE IF NOT EXISTS private.wallet_reconciliation_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  asset text NOT NULL,
  source_type text NOT NULL,
  source_id text,
  old_value numeric NOT NULL,
  new_value numeric NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.wallet_reconciliation_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.wallet_reconciliation_audit FROM PUBLIC, anon, authenticated;


-- Apply all historical corrections under one lock/transaction so wallet writes
-- cannot race the ledger repair.
DO $reconcile$
DECLARE
  v_row record;
  v_new_balance numeric;
BEGIN
  LOCK TABLE public.wallets IN SHARE ROW EXCLUSIVE MODE;
  LOCK TABLE public.wallet_transactions IN SHARE ROW EXCLUSIVE MODE;

  -- Correct positive values incorrectly recorded as debit amounts by the
  -- legacy AFN swap. The wallet had already been debited.
  INSERT INTO private.wallet_reconciliation_audit(
    user_id, asset, source_type, source_id, old_value, new_value, reason
  )
  SELECT user_id, asset, 'wallet_transaction', id::text, amount, -abs(amount),
         'Corrected positive AFN Wallet gross-input debit to negative ledger amount.'
  FROM public.wallet_transactions
  WHERE description = 'AFN Wallet swap · gross input'
    AND transaction_type = 'debit'
    AND amount > 0;

  UPDATE public.wallet_transactions
  SET amount = -abs(amount)
  WHERE description = 'AFN Wallet swap · gross input'
    AND transaction_type = 'debit'
    AND amount > 0;

  -- AFN wallet balances use two decimal places. Align legacy AFN swap output
  -- rows with the actual precision stored in the wallet.
  INSERT INTO private.wallet_reconciliation_audit(
    user_id, asset, source_type, source_id, old_value, new_value, reason
  )
  SELECT user_id, asset, 'wallet_transaction', id::text, amount, round(amount, 2),
         'Aligned historical AFN swap output ledger precision with the two-decimal AFN wallet.'
  FROM public.wallet_transactions
  WHERE description = 'AFN Wallet swap · net output'
    AND transaction_type = 'credit'
    AND asset = 'AFN'
    AND amount <> round(amount, 2);

  UPDATE public.wallet_transactions
  SET amount = round(amount, 2)
  WHERE description = 'AFN Wallet swap · net output'
    AND transaction_type = 'credit'
    AND asset = 'AFN'
    AND amount <> round(amount, 2);

  -- Reconcile only small historical precision deltas against completed
  -- ledger entries. Do not touch accounts with incomplete transactions or
  -- withdrawals that have already debited the wallet.
  FOR v_row IN
    WITH ledger AS (
      SELECT user_id, asset, round(sum(amount), 8) AS ledger_balance
      FROM public.wallet_transactions
      WHERE status = 'completed' AND asset IN ('USD', 'AFN')
      GROUP BY user_id, asset
    ),
    candidates AS (
      SELECT w.user_id, 'USD'::text AS asset,
             w.balance_usd::numeric AS old_balance, l.ledger_balance
      FROM public.wallets w
      JOIN ledger l ON l.user_id = w.user_id AND l.asset = 'USD'
      WHERE abs(w.balance_usd - l.ledger_balance) > 0.00000001
        AND abs(w.balance_usd - l.ledger_balance) <= 0.05
        AND NOT EXISTS (
          SELECT 1 FROM public.wallet_transactions wt
          WHERE wt.user_id = w.user_id AND wt.asset = 'USD' AND wt.status <> 'completed'
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.withdrawal_requests wr
          WHERE wr.user_id = w.user_id AND wr.asset = 'USD'
            AND wr.status IN ('pending', 'approved') AND wr.balance_debited_at IS NOT NULL
        )
      UNION ALL
      SELECT w.user_id, 'AFN'::text AS asset,
             w.balance_afn::numeric AS old_balance, round(l.ledger_balance, 2) AS ledger_balance
      FROM public.wallets w
      JOIN ledger l ON l.user_id = w.user_id AND l.asset = 'AFN'
      WHERE abs(w.balance_afn - round(l.ledger_balance, 2)) > 0.00000001
        AND abs(w.balance_afn - round(l.ledger_balance, 2)) <= 0.05
        AND NOT EXISTS (
          SELECT 1 FROM public.wallet_transactions wt
          WHERE wt.user_id = w.user_id AND wt.asset = 'AFN' AND wt.status <> 'completed'
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.withdrawal_requests wr
          WHERE wr.user_id = w.user_id AND wr.asset = 'AFN'
            AND wr.status IN ('pending', 'approved') AND wr.balance_debited_at IS NOT NULL
        )
    )
    SELECT * FROM candidates
  LOOP
    v_new_balance := CASE WHEN v_row.asset = 'AFN'
                          THEN round(v_row.ledger_balance, 2)
                          ELSE round(v_row.ledger_balance, 8) END;
    INSERT INTO private.wallet_reconciliation_audit(
      user_id, asset, source_type, source_id, old_value, new_value, reason
    ) VALUES (
      v_row.user_id, v_row.asset, 'wallet_balance', v_row.user_id::text,
      v_row.old_balance, v_new_balance,
      'Reconciled a small historical precision delta to the completed wallet transaction ledger.'
    );

    IF v_row.asset = 'USD' THEN
      UPDATE public.wallets SET balance_usd = v_new_balance, updated_at = now()
      WHERE user_id = v_row.user_id;
    ELSE
      UPDATE public.wallets SET balance_afn = v_new_balance, updated_at = now()
      WHERE user_id = v_row.user_id;
    END IF;
  END LOOP;
END;
$reconcile$;
