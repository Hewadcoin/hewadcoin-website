-- Require approved KYC and an active account before member referral data is exposed.
-- This does not alter referral relationships, commission calculations, or existing rewards.

create or replace function public.hwc_referral_dashboard()
returns jsonb
language plpgsql
stable
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = v_uid
      and p.kyc_status = 'approved'
      and p.account_status = 'active'
  ) then
    raise exception 'Approved KYC and an active account are required to access Referral.' using errcode = '42501';
  end if;
  return private.hwc_referral_dashboard_internal();
end;
$function$;

-- Preserve each existing referral response and calculation, adding only the
-- same member-level authorization check immediately after authentication.
do $migration$
declare
  v_signature regprocedure;
  v_definition text;
  v_patched text;
begin
  foreach v_signature in array array[
    'private.hwc_referral_dashboard_internal()'::regprocedure,
    'public.hwc_referral_member_level_details(integer)'::regprocedure,
    'public.hwc_referral_member_dashboard()'::regprocedure,
    'public.hwc_get_simple_referral_dashboard()'::regprocedure
  ]
  loop
    v_definition := pg_get_functiondef(v_signature);
    v_patched := regexp_replace(
      v_definition,
      '(if v_uid is null then[[:space:]]*raise exception ''Authentication required\.?'';[[:space:]]*end if;)',
      E'\\1\n  if not exists (select 1 from public.profiles p where p.id = v_uid and p.kyc_status = ''approved'' and p.account_status = ''active'') then\n    raise exception ''Approved KYC and an active account are required to access Referral.'' using errcode = ''42501'';\n  end if;',
      'i'
    );
    if v_patched = v_definition then
      raise exception 'Could not safely add the referral KYC guard to %.', v_signature;
    end if;
    execute v_patched;
  end loop;
end;
$migration$;
