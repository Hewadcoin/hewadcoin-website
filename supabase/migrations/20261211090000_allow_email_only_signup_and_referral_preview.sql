-- Keep the approved email-only registration form compatible with the profile trigger.
-- Mobile number remains optional; if supplied, its existing validation and uniqueness checks remain enforced.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_inviter_id uuid;
  v_personal_code text;
  v_email text;
  v_mobile text;
  v_mobile_digits text;
  v_max_code bigint;
  v_inviter_code text;
  v_is_ambassador boolean := false;
begin
  if tg_op = 'UPDATE' then
    update public.profiles
       set email_verified = (new.email_confirmed_at is not null),
           updated_at = now()
     where id = new.id;
    return new;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(19062026, 10);
  v_email := lower(trim(coalesce(new.email, '')));
  v_mobile := coalesce(nullif(trim(new.raw_user_meta_data->>'mobile_number'), ''), nullif(trim(new.raw_user_meta_data->>'phone'), ''));
  v_mobile_digits := case when v_mobile is null then null else public.normalize_mobile_number(v_mobile, null) end;
  v_inviter_code := upper(trim(coalesce(
    nullif(new.raw_user_meta_data->>'referred_by_code', ''),
    nullif(new.raw_user_meta_data->>'referral_code', ''),
    nullif(new.raw_user_meta_data->>'referralCode', ''),
    ''
  )));
  if v_mobile is not null and v_mobile_digits is null then
    raise exception 'The mobile number format is invalid.';
  end if;
  if v_mobile_digits is not null and exists (
    select 1 from public.profiles p
    where public.normalize_mobile_number(p.mobile_number, p.country) = v_mobile_digits
      and p.id <> new.id
  ) then
    raise exception 'This mobile number is already registered.';
  end if;
  if v_email = 'hewadcoin@gmail.com' then
    if lower(v_inviter_code) <> 'hewadcoin' then
      raise exception 'The administrator account must use the special registration code HewadCoin.';
    end if;
    if exists (
      select 1 from public.profiles p
      where upper(p.referral_code) = 'AFGH1010' and p.id <> new.id
    ) then
      raise exception 'The administrator referral code AFGH1010 is already assigned.';
    end if;
    v_personal_code := 'AFGH1010';
    v_inviter_id := null;
  else
    if lower(v_inviter_code) = 'hewadcoin' then
      raise exception 'HewadCoin is reserved for the administrator registration only.';
    end if;
    select a.user_id into v_inviter_id
    from public.ambassador_accounts a
    where upper(a.ambassador_code) = v_inviter_code and a.enabled = true
    limit 1;
    if v_inviter_id is not null then
      v_is_ambassador := true;
    elsif v_inviter_code <> '' then
      select p.id into v_inviter_id
      from public.profiles p
      where upper(p.referral_code) = v_inviter_code
      limit 1;
      if v_inviter_id is null then
        raise exception 'Invalid referral code. Please check it and try again.';
      end if;
    else
      v_inviter_id := null;
    end if;
    select coalesce(max(substring(p.referral_code from 5)::bigint), 1010)
      into v_max_code
    from public.profiles p
    where p.referral_code ~ '^AFGH[0-9]+$';
    v_personal_code := 'AFGH' || (v_max_code + 1)::text;
  end if;
  insert into public.profiles(
    id, first_name, last_name, username, mobile_number,
    referral_code, referred_by, ambassador_referrer_id,
    email_verified, account_status
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'first_name'), ''), nullif(trim(new.raw_user_meta_data->>'given_name'), '')),
    coalesce(nullif(trim(new.raw_user_meta_data->>'last_name'), ''), nullif(trim(new.raw_user_meta_data->>'family_name'), '')),
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    v_mobile,
    v_personal_code,
    v_inviter_id,
    case when v_is_ambassador then v_inviter_id else null end,
    (new.email_confirmed_at is not null),
    'pending'
  );
  insert into public.wallets(user_id) values (new.id) on conflict(user_id) do nothing;
  if v_email = 'hewadcoin@gmail.com' then
    insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict do nothing;
  else
    insert into public.user_roles(user_id, role) values (new.id, 'member') on conflict do nothing;
  end if;
  return new;
end;
$function$;

-- Referral validation returns only the code owner's display name and code.
-- Supports both member referral codes and enabled ambassador codes.
create or replace function public.lookup_referral_code(p_code text)
returns table(owner_name text, referral_code text)
language sql
stable
security definer
set search_path to ''
as $function$
  select
    coalesce(nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'HEWAD COIN Member'),
    p.referral_code
  from public.profiles p
  where upper(trim(p.referral_code)) = upper(trim(coalesce(p_code, '')))
  union all
  select
    coalesce(nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'HEWAD COIN Ambassador'),
    a.ambassador_code
  from public.ambassador_accounts a
  join public.profiles p on p.id = a.user_id
  where a.enabled = true
    and upper(trim(a.ambassador_code)) = upper(trim(coalesce(p_code, '')))
  limit 1;
$function$;
