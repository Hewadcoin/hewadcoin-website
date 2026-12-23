-- Gift redemption receipt fields and idempotent Telegram notification.
-- This preserves the existing gift eligibility, claim limits and wallet-credit rules.

create or replace function private.hwc_redeem_gift_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_today date := (now() at time zone 'Asia/Kabul')::date;
  v_code public.gift_codes%rowtype;
  v_claim_id uuid;
  v_account_status text;
  v_kyc_status text;
  v_daily_enabled boolean;
  v_previous_balance numeric;
  v_new_balance numeric;
begin
  if v_uid is null then raise exception 'Please sign in to redeem a gift code.'; end if;

  select p.account_status,p.kyc_status into v_account_status,v_kyc_status
  from public.profiles p where p.id=v_uid;
  if not found or v_account_status <> 'active' then
    raise exception 'Your account must be active to redeem a Gift Code.';
  end if;
  if v_kyc_status <> 'approved' then
    raise exception 'KYC verification must be approved before redeeming a Gift Code.';
  end if;
  if length(trim(coalesce(p_code,''))) < 4 then raise exception 'Enter a valid gift code.'; end if;

  perform pg_advisory_xact_lock(hashtext('hewad-gift-user:' || v_uid::text));
  select * into v_code from public.gift_codes
  where code=upper(regexp_replace(trim(p_code),'[[:space:]]+','','g'))
  for update;
  if not found then raise exception 'This gift code does not exist.'; end if;
  if not v_code.active then raise exception 'This gift code is no longer active.'; end if;
  if v_code.starts_at is not null and now() < v_code.starts_at then raise exception 'This gift code is not active yet.'; end if;
  if v_code.expires_at is not null and now() >= v_code.expires_at then raise exception 'This gift code has expired.'; end if;
  if v_code.max_claims is not null and v_code.claims_count >= v_code.max_claims then
    raise exception 'This special gift code has reached its usage limit.';
  end if;
  if v_code.gift_type='daily' then
    select enabled into v_daily_enabled from public.daily_gift_settings where id=true;
    if v_daily_enabled is false then raise exception 'Telegram Bot Gift Code is OFF.'; end if;
  end if;
  if exists(select 1 from public.gift_claims where gift_code_id=v_code.id and user_id=v_uid) then
    if v_code.gift_type='daily' then
      raise exception 'You have already claimed this daily gift code.';
    else
      raise exception 'You have already used this gift code.';
    end if;
  end if;
  if v_code.gift_type='daily' and exists (
    select 1 from public.gift_claims gc
    join public.gift_codes g on g.id=gc.gift_code_id
    where gc.user_id=v_uid and g.gift_type='daily'
      and gc.created_at > now()-interval '24 hours'
  ) then
    raise exception 'You can claim another daily gift 24 hours after your previous reward.';
  end if;

  insert into public.wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
  select balance_hwc into v_previous_balance
  from public.wallets where user_id=v_uid for update;

  update public.wallets
  set balance_hwc=balance_hwc+v_code.reward_amount,updated_at=now()
  where user_id=v_uid
  returning balance_hwc into v_new_balance;

  insert into public.gift_claims(gift_code_id,user_id,claim_date,asset,amount)
  values(v_code.id,v_uid,v_today,'HDC',v_code.reward_amount)
  returning id into v_claim_id;
  update public.gift_codes set claims_count=claims_count+1 where id=v_code.id;

  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(v_uid,'HDC',v_code.reward_amount,'credit','completed',
    case when v_code.gift_type='daily' then 'Daily Gift Reward' else 'Special Gift Reward' end,
    v_claim_id::text,v_uid);

  return jsonb_build_object(
    'claim_id',v_claim_id,'asset','HDC','amount',v_code.reward_amount,
    'claimed_at',now(),'claim_date',v_today,'claim_number',v_code.claims_count+1,
    'max_claims',v_code.max_claims,'gift_type',v_code.gift_type,
    'previous_balance',coalesce(v_previous_balance,0),'new_balance',coalesce(v_new_balance,0)
  );
end
$function$;

create or replace function private.hwc_enqueue_telegram_gift_notification()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_new_balance numeric;
  v_gift_type text;
  v_account_name text;
begin
  select w.balance_hwc into v_new_balance
  from public.wallets w
  where w.user_id=new.user_id;

  select g.gift_type into v_gift_type
  from public.gift_codes g
  where g.id=new.gift_code_id;

  select coalesce(
    nullif(trim(concat_ws(' ',p.first_name,p.last_name)),''),
    nullif(trim(p.username),''),
    '—'
  ) into v_account_name
  from public.profiles p
  where p.id=new.user_id;

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.user_id,
    'gift_redeemed:'||new.id::text,
    'gift_redeemed',
    jsonb_build_object(
      'account_name',coalesce(v_account_name,'—'),
      'gift_type',coalesce(v_gift_type,'special'),
      'amount',new.amount,
      'coin',new.asset,
      'previous_balance',coalesce(v_new_balance,0)-new.amount,
      'new_balance',coalesce(v_new_balance,0),
      'redeemed_at',new.created_at,
      'status','Completed'
    )
  );
  return new;
end
$function$;

drop trigger if exists hwc_telegram_gift_redeemed on public.gift_claims;
create trigger hwc_telegram_gift_redeemed
after insert on public.gift_claims
for each row execute function private.hwc_enqueue_telegram_gift_notification();
