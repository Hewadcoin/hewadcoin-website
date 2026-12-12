-- Allow secure HDC transfers by email OR referral code.
-- Recipient details remain limited to an eligible display name and status.
begin;

do $migration$
declare
  d text;
  old_lookup text := $old$
  else
    return query select false, null::text, 'NOT_FOUND'::text;
    return;
  end if;
$old$;
  new_lookup text := $new$
  elsif position('@' in v_identifier)=0 then
    select p.id,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''),
           p.email_verified,
           (u.email_confirmed_at is not null),
           p.account_status,
           p.kyc_status
      into v_recipient, v_name, v_email_verified, v_email_confirmed, v_account_status, v_kyc_status
      from public.profiles p
      join auth.users u on u.id = p.id
     where lower(coalesce(p.referral_code,'')) = lower(v_identifier)
     limit 1;
  else
    return query select false, null::text, 'NOT_FOUND'::text;
    return;
  end if;
$new$;
  old_transfer_validation text := $old$
  if v_identifier is null or position('@' in v_identifier)=0 or length(v_identifier)<6 or length(v_identifier)>254 then
    raise exception 'Enter a valid recipient email address.';
  end if;
$old$;
  new_transfer_validation text := $new$
  if v_identifier is null or length(v_identifier)<3 or length(v_identifier)>254 then
    raise exception 'Enter a valid recipient email address or referral code.';
  end if;
$new$;
  old_email_filter text := $old$where lower(coalesce(u.email,''))=lower(v_identifier)$old$;
  new_email_filter text := $new$where (
      (position('@' in v_identifier)>0 and lower(coalesce(u.email,''))=lower(v_identifier))
      or
      (position('@' in v_identifier)=0 and lower(coalesce(p.referral_code,''))=lower(v_identifier))
    )$new$;
begin
  d := pg_get_functiondef('hewad_api.hdc_lookup_hewad_recipient(text)'::regprocedure);
  d := replace(d, 'length(v_identifier) < 6', 'length(v_identifier) < 3');
  if position('length(v_identifier) < 3' in d)=0 then
    raise exception 'Could not update recipient lookup identifier validation.';
  end if;
  if position('p.referral_code' in d)=0 then
    if position(old_lookup in d)=0 then
      raise exception 'Could not locate recipient lookup fallback block.';
    end if;
    d := replace(d, old_lookup, new_lookup);
  end if;
  execute d;

  d := pg_get_functiondef('hewad_api.hdc_send_hewad_v2(text,numeric,uuid,text)'::regprocedure);
  if position('p.referral_code' in d)=0 then
    if position(old_transfer_validation in d)=0 then
      raise exception 'Could not locate secure transfer validation block.';
    end if;
    d := replace(d, old_transfer_validation, new_transfer_validation);
    if position(old_email_filter in d)=0 then
      raise exception 'Could not locate secure transfer email lookup filter.';
    end if;
    d := replace(d, old_email_filter, new_email_filter);
  end if;
  execute d;
end
$migration$;

commit;
