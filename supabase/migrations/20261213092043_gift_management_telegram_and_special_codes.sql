alter table public.daily_gift_settings add column if not exists enabled boolean not null default true;

create or replace function private.hwc_admin_get_daily_gift_config()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_settings public.daily_gift_settings%rowtype; v_code public.gift_codes%rowtype;
begin
  if (select auth.uid()) is null or not (select public.admin_mgmt_has_permission('gift_management')) then raise exception 'Administrator access required.'; end if;
  select * into v_settings from public.daily_gift_settings where id=true;
  if not found then
    insert into public.daily_gift_settings(id,reward_amount,enabled) values(true,8,true) returning * into v_settings;
  end if;
  select * into v_code from public.gift_codes where gift_type='daily' and active=true and starts_at<=now() and expires_at>now() order by created_at desc limit 1;
  return jsonb_build_object('enabled',coalesce(v_settings.enabled,true),'reward_amount',v_settings.reward_amount,'code',v_code.code,'expires_at',v_code.expires_at);
end; $$;

create or replace function public.hwc_admin_get_daily_gift_config()
returns jsonb language sql security definer set search_path = '' as $$ select private.hwc_admin_get_daily_gift_config(); $$;
revoke all on function public.hwc_admin_get_daily_gift_config() from public, anon;
grant execute on function public.hwc_admin_get_daily_gift_config() to authenticated;

create or replace function private.hwc_admin_set_daily_gift_enabled(p_enabled boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not (select public.admin_mgmt_has_permission('gift_management')) then raise exception 'Administrator access required.'; end if;
  insert into public.daily_gift_settings(id,reward_amount,enabled,updated_by,updated_at)
  values(true,8,coalesce(p_enabled,false),(select auth.uid()),now())
  on conflict(id) do update set enabled=excluded.enabled,updated_by=excluded.updated_by,updated_at=now();
  if not coalesce(p_enabled,false) then update public.gift_codes set active=false where gift_type='daily' and active=true; end if;
  return coalesce(p_enabled,false);
end; $$;

create or replace function public.hwc_admin_set_daily_gift_enabled(p_enabled boolean)
returns boolean language sql security definer set search_path = '' as $$ select private.hwc_admin_set_daily_gift_enabled(p_enabled); $$;
revoke all on function public.hwc_admin_set_daily_gift_enabled(boolean) from public, anon;
grant execute on function public.hwc_admin_set_daily_gift_enabled(boolean) to authenticated;

create or replace function private.hwc_admin_gift_eligible_user_count()
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count bigint;
begin
  if (select auth.uid()) is null or not (select public.admin_mgmt_has_permission('gift_management')) then raise exception 'Administrator access required.'; end if;
  if public.hwc_site_feature_state('dashboard.gift') is distinct from 'on' or public.hwc_site_feature_state('site.gift.code') is distinct from 'on' then return 0; end if;
  select count(*) into v_count from public.profiles where account_status='active' and kyc_status='approved';
  return least(v_count,2147483647)::integer;
end; $$;

create or replace function public.hwc_admin_gift_eligible_user_count()
returns integer language sql security definer set search_path = '' as $$ select private.hwc_admin_gift_eligible_user_count(); $$;
revoke all on function public.hwc_admin_gift_eligible_user_count() from public, anon;
grant execute on function public.hwc_admin_gift_eligible_user_count() to authenticated;

create or replace function public.hwc_bot_get_daily_gift()
returns jsonb language plpgsql security definer set search_path = 'public','extensions','pg_temp' as $function$
declare v_code public.gift_codes%rowtype; v_amount numeric; v_code_text text; v_enabled boolean;
begin
  if public.hwc_site_feature_state('dashboard.gift') is distinct from 'on' or public.hwc_site_feature_state('site.gift.daily') is distinct from 'on' then raise exception 'Daily Gift is temporarily unavailable.' using errcode='55000'; end if;
  perform pg_advisory_xact_lock(hashtext('hewad-daily-gift-global'));
  select reward_amount,enabled into v_amount,v_enabled from public.daily_gift_settings where id=true;
  if v_enabled is false then raise exception 'Telegram Bot Gift Code is OFF.' using errcode='55000'; end if;
  if v_amount is null then v_amount:=8; end if;
  select * into v_code from public.gift_codes where gift_type='daily' and active=true and starts_at<=now() and expires_at>now() order by created_at desc limit 1 for update;
  if not found then
    loop
      v_code_text:=lpad((('x'||encode(gen_random_bytes(4),'hex'))::bit(32)::bigint % 100000000)::text,8,'0');
      exit when not exists(select 1 from public.gift_codes where code=v_code_text);
    end loop;
    insert into public.gift_codes(code,asset,reward_amount,starts_at,expires_at,max_claims,active,created_by,gift_type)
    values(v_code_text,'HDC',v_amount,now(),now()+interval '24 hours',null,true,null,'daily') returning * into v_code;
  end if;
  return jsonb_build_object('code',v_code.code,'date',(now() at time zone 'Asia/Kabul')::date,'expires_at',v_code.expires_at);
end $function$;

create or replace function private.hwc_redeem_gift_code(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare v_uid uuid:=(select auth.uid()); v_today date:=(now() at time zone 'Asia/Kabul')::date; v_code public.gift_codes%rowtype; v_claim_id uuid; v_account_status text; v_kyc_status text; v_daily_enabled boolean;
begin
  if v_uid is null then raise exception 'Please sign in to redeem a gift code.'; end if;
  select p.account_status,p.kyc_status into v_account_status,v_kyc_status from public.profiles p where p.id=v_uid;
  if not found or v_account_status<>'active' then raise exception 'Your account must be active to redeem a Gift Code.'; end if;
  if v_kyc_status<>'approved' then raise exception 'KYC verification must be approved before redeeming a Gift Code.'; end if;
  if length(trim(coalesce(p_code,'')))<4 then raise exception 'Enter a valid gift code.'; end if;
  perform pg_advisory_xact_lock(hashtext('hewad-gift-user:'||v_uid::text));
  select * into v_code from public.gift_codes where code=upper(regexp_replace(trim(p_code),'[[:space:]]+','','g')) for update;
  if not found then raise exception 'This gift code does not exist.'; end if;
  if not v_code.active then raise exception 'This gift code is no longer active.'; end if;
  if v_code.starts_at is not null and now()<v_code.starts_at then raise exception 'This gift code is not active yet.'; end if;
  if v_code.expires_at is not null and now()>=v_code.expires_at then raise exception 'This gift code has expired.'; end if;
  if v_code.max_claims is not null and v_code.claims_count>=v_code.max_claims then raise exception 'This special gift code has reached its usage limit.'; end if;
  if v_code.gift_type='daily' then
    select enabled into v_daily_enabled from public.daily_gift_settings where id=true;
    if v_daily_enabled is false then raise exception 'Telegram Bot Gift Code is OFF.'; end if;
  end if;
  if exists(select 1 from public.gift_claims where gift_code_id=v_code.id and user_id=v_uid) then
    if v_code.gift_type='daily' then raise exception 'You have already claimed this daily gift code.'; else raise exception 'You have already used this gift code.'; end if;
  end if;
  if v_code.gift_type='daily' and exists(select 1 from public.gift_claims gc join public.gift_codes g on g.id=gc.gift_code_id where gc.user_id=v_uid and g.gift_type='daily' and gc.created_at>now()-interval '24 hours') then
    raise exception 'You can claim another daily gift 24 hours after your previous reward.';
  end if;
  insert into public.wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
  perform 1 from public.wallets where user_id=v_uid for update;
  update public.wallets set balance_hwc=balance_hwc+v_code.reward_amount,updated_at=now() where user_id=v_uid;
  insert into public.gift_claims(gift_code_id,user_id,claim_date,asset,amount) values(v_code.id,v_uid,v_today,'HDC',v_code.reward_amount) returning id into v_claim_id;
  update public.gift_codes set claims_count=claims_count+1 where id=v_code.id;
  insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(v_uid,'HDC',v_code.reward_amount,'credit','completed',case when v_code.gift_type='daily' then 'Daily Gift Reward' else 'Special Gift Reward' end,v_claim_id::text,v_uid);
  return jsonb_build_object('claim_id',v_claim_id,'asset','HDC','amount',v_code.reward_amount,'claimed_at',now(),'claim_date',v_today,'claim_number',v_code.claims_count+1,'max_claims',v_code.max_claims,'gift_type',v_code.gift_type);
end $function$;

revoke all on function private.hwc_admin_get_daily_gift_config() from public, anon, authenticated;
revoke all on function private.hwc_admin_set_daily_gift_enabled(boolean) from public, anon, authenticated;
revoke all on function private.hwc_admin_gift_eligible_user_count() from public, anon, authenticated;
