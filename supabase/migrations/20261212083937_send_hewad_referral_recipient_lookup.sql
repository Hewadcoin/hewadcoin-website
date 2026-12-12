begin;
do $migration$
declare
  v_lookup text;
  v_send text;
begin
  v_lookup := pg_get_functiondef('hewad_api.hdc_lookup_hewad_recipient(text)'::regprocedure);
  v_lookup := replace(
    v_lookup,
    $old$  if position('@' in v_identifier) > 0 then
    select p.id,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''),
           p.email_verified,
           (u.email_confirmed_at is not null),
           p.account_status,
           p.kyc_status
      into v_recipient, v_name, v_email_verified, v_email_confirmed, v_account_status, v_kyc_status
      from public.profiles p
      join auth.users u on u.id = p.id
     where lower(u.email) = lower(v_identifier)
     limit 1;
  else
    return query select false, null::text, 'NOT_FOUND'::text;
    return;
  end if;$old$,
    $new$  select p.id,
         nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''),
         p.email_verified,
         (u.email_confirmed_at is not null),
         p.account_status,
         p.kyc_status
    into v_recipient, v_name, v_email_verified, v_email_confirmed, v_account_status, v_kyc_status
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.ambassador_accounts a on a.user_id = p.id and a.enabled = true
   where (position('@' in v_identifier) > 0 and lower(u.email) = lower(v_identifier))
      or upper(coalesce(p.referral_code, '')) = upper(v_identifier)
      or upper(coalesce(a.ambassador_code, '')) = upper(v_identifier)
   limit 1;$new$
  );
  if position('upper(coalesce(p.referral_code' in v_lookup) = 0 then
    raise exception 'Recipient lookup migration did not apply its referral-code change.';
  end if;
  execute v_lookup;

  v_send := pg_get_functiondef('hewad_api.hdc_send_hewad_v2(text,numeric,uuid,text)'::regprocedure);
  v_send := replace(
    v_send,
    $old$if v_identifier is null or position('@' in v_identifier)=0 or length(v_identifier)<6 or length(v_identifier)>254 then
    raise exception 'Enter a valid recipient email address.';
  end if;$old$,
    $new$if v_identifier is null or length(v_identifier)<6 or length(v_identifier)>254 then
    raise exception 'Enter a valid recipient email or referral code.';
  end if;$new$
  );
  v_send := replace(
    v_send,
    $old$    from public.profiles p
    left join auth.users u on u.id = p.id
   where lower(coalesce(u.email,''))=lower(v_identifier)
   limit 1;$old$,
    $new$    from public.profiles p
    left join auth.users u on u.id = p.id
    left join public.ambassador_accounts a on a.user_id = p.id and a.enabled = true
   where (position('@' in v_identifier) > 0 and lower(coalesce(u.email,''))=lower(v_identifier))
      or upper(coalesce(p.referral_code,''))=upper(v_identifier)
      or upper(coalesce(a.ambassador_code,''))=upper(v_identifier)
   limit 1;$new$
  );
  if position('upper(coalesce(p.referral_code' in v_send) = 0 then
    raise exception 'Transfer RPC migration did not apply its referral-code change.';
  end if;
  execute v_send;
end
$migration$;
commit;