-- Re-check current member eligibility at the point an administrator credits a
-- deposit or completes a payout. A request created while KYC was approved must
-- not bypass a later account block or KYC revocation.
DO $patch$
DECLARE
  v_def text;
  v_old text;
  v_new text;
BEGIN
  -- Legacy AFN deposit request: require both active account and approved KYC
  -- in the private implementation and its public RPC wrapper.
  v_def := pg_get_functiondef('private.hwc_afn_deposit_request(numeric)'::regprocedure);
  v_old := 'if auth.uid() is null then raise exception ''Authentication required.'';end if;';
  v_new := v_old || 'if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.kyc_status=''approved'' and p.account_status=''active'') then raise exception ''An active account with approved KYC is required for deposits.'' using errcode=''42501'';end if;';
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'AFN deposit private guard anchor not found.'; END IF;
  v_def := replace(v_def, v_old, v_new);
  EXECUTE v_def;

  v_def := pg_get_functiondef('public.hwc_afn_deposit_request(numeric)'::regprocedure);
  v_old := 'p.kyc_status=''approved''';
  v_new := 'p.kyc_status=''approved'' and p.account_status=''active''';
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'AFN deposit public KYC anchor not found.'; END IF;
  v_def := replace(v_def, v_old, v_new);
  EXECUTE v_def;

  -- Manual deposit approvals must re-check the recipient's current eligibility.
  v_def := pg_get_functiondef('private.hwc_review_financial_request(text,uuid,text,text)'::regprocedure);
  v_old := 'if d.status<>''pending'' then raise exception ''This request has already been reviewed.''; end if;';
  v_new := v_old || E'\n  if p_decision=''approved'' and not exists(select 1 from public.profiles p where p.id=d.user_id and p.kyc_status=''approved'' and p.account_status=''active'') then raise exception ''Member must have an active account and approved KYC before a deposit can be approved.'' using errcode=''42501''; end if;';
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'Manual deposit review anchor not found.'; END IF;
  v_def := replace(v_def, v_old, v_new);

  -- Withdrawal approval must also re-check current eligibility.
  v_old := 'if not found then raise exception ''Withdrawal request not found.''; end if;';
  v_new := v_old || E'\n  if p_decision=''approved'' and not exists(select 1 from public.profiles p where p.id=w.user_id and p.kyc_status=''approved'' and p.account_status=''active'') then raise exception ''Member must have an active account and approved KYC before a withdrawal can be approved.'' using errcode=''42501''; end if;';
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'Withdrawal review anchor not found.'; END IF;
  v_def := replace(v_def, v_old, v_new);
  EXECUTE v_def;

  -- AFN-to-HDC manual deposit approval must re-check current KYC/account status.
  v_def := pg_get_functiondef('private.hwc_review_afn_hdc_deposit_core(uuid,uuid,text,text)'::regprocedure);
  v_old := 'if p_decision=''approve'' then';
  v_new := 'if p_decision=''approve'' and not exists(select 1 from public.profiles p where p.id=v_request.user_id and p.kyc_status=''approved'' and p.account_status=''active'') then raise exception ''Member must have an active account and approved KYC before an AFN deposit can be approved.'' using errcode=''42501''; end if;' || v_old;
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'AFN-HDC deposit approval anchor not found.'; END IF;
  v_def := replace(v_def, v_old, v_new);
  EXECUTE v_def;

  -- Do not complete an already-approved payout if the member is no longer eligible.
  v_def := pg_get_functiondef('private.hwc_admin_complete_withdrawal(uuid,text)'::regprocedure);
  v_old := 'IF w.status<>''approved'' THEN RAISE EXCEPTION ''Accept the request before completing it.''; END IF;';
  v_new := v_old || ' IF NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=w.user_id AND p.kyc_status=''approved'' AND p.account_status=''active'') THEN RAISE EXCEPTION ''Member must have an active account and approved KYC before payout completion.'' USING ERRCODE=''42501''; END IF;';
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'Withdrawal completion anchor not found.'; END IF;
  v_def := replace(v_def, v_old, v_new);
  EXECUTE v_def;
END;
$patch$;
