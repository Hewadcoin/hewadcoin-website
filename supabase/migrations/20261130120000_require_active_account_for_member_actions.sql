-- HEWAD COIN: enforce active account status at the database boundary.
-- Keep the existing KYC requirement and add a strict active-account requirement.
create or replace function private.enforce_approved_kyc_for_member_action()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_status text;
  v_account_status text;
begin
  select p.kyc_status, p.account_status
    into v_status, v_account_status
    from public.profiles p
   where p.id = new.user_id;

  if not found then
    raise exception 'A valid HEWAD COIN account is required.';
  end if;
  if v_status is distinct from 'approved' then
    raise exception 'KYC verification must be approved before using this service.';
  end if;
  if v_account_status is distinct from 'active' then
    raise exception 'Your account must be active to use this service.';
  end if;
  return new;
end;
$function$;

-- Preserve the full existing staking implementation while adding account_status='active'.
do $migration$
declare
  v_def text;
  v_original text;
begin
  v_def := pg_get_functiondef('private.hwc_start_staking(uuid,numeric)'::regprocedure);
  v_original := v_def;
  v_def := replace(v_def,
    '  v_kyc_status text;',
    '  v_kyc_status text;' || E'\n  v_account_status text;');
  v_def := replace(v_def,
    'select pr.kyc_status' || E'\n    into v_kyc_status',
    'select pr.kyc_status, pr.account_status' || E'\n    into v_kyc_status, v_account_status');
  v_def := replace(v_def,
    '  if v_kyc_status is distinct from ''approved'' then',
    '  if v_account_status is distinct from ''active'' then' || E'\n    raise exception ''Your account must be active to stake.'';' || E'\n  end if;' || E'\n\n  if v_kyc_status is distinct from ''approved'' then');
  if v_def = v_original or position('v_account_status' in v_def) = 0 then
    raise exception 'Could not safely patch the staking account-status guard.';
  end if;
  execute v_def;
end;
$migration$;

-- Mining must require active, not merely "not suspended".
do $migration$
declare
  v_def text;
  v_original text;
begin
  v_def := pg_get_functiondef('private.hwc_mining_click()'::regprocedure);
  v_original := v_def;
  v_def := replace(v_def, 'p.account_status<>''suspended''', 'p.account_status=''active''');
  if v_def = v_original then
    raise exception 'Could not safely patch the mining account-status guard.';
  end if;
  execute v_def;
end;
$migration$;
