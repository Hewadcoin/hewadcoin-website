create or replace function public.admin_bot_generate_code(p_user_id uuid)
returns table(access_code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_code text;
  v_expiry timestamptz := now() + interval '1 minute';
  v_user_exists boolean;
begin
  if not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can generate Bot Access Codes.' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'Choose a valid website account.'; end if;
  select exists(select 1 from auth.users where id=p_user_id) into v_user_exists;
  if not v_user_exists then raise exception 'Website user not found.'; end if;
  update public.admin_bot_access_codes set used_at=coalesce(used_at,now())
   where user_id=p_user_id and used_at is null;
  loop
    v_code := ((mod(('x'||substr(encode(extensions.gen_random_bytes(16),'hex'),1,15))::bit(60)::bigint,9000000000)+1000000000)::bigint)::text;
    exit when not exists(select 1 from public.admin_bot_access_codes where code_hash=encode(extensions.digest(v_code,'sha256'),'hex'));
  end loop;
  insert into public.admin_bot_access_codes(user_id,code_hash,expires_at,created_by)
  values(p_user_id,encode(extensions.digest(v_code,'sha256'),'hex'),v_expiry,auth.uid());
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(auth.uid(),p_user_id,'admin_bot_access_code_generated',
         jsonb_build_object('expires_at',v_expiry,'code_last_four',right(v_code,4)));
  return query select v_code,v_expiry;
end;
$function$;

create or replace function public.admin_bot_submit_connection(
  p_code text,p_telegram_user_id bigint,p_telegram_username text default null,
  p_telegram_first_name text default null,p_telegram_last_name text default null
)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_code public.admin_bot_access_codes%rowtype;
  v_request_id uuid;
  v_attempts integer;
  v_owner_id constant uuid := '2d92f1b7-5134-4026-837f-fb3056923a04';
  v_permissions text[] := array['dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management','send_hdc','staking_management','position_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings'];
begin
  if p_telegram_user_id is null or p_telegram_user_id <= 0 then raise exception 'Invalid Telegram identity.'; end if;
  insert into public.admin_bot_connection_attempts(telegram_user_id) values(p_telegram_user_id);
  select count(*) into v_attempts from public.admin_bot_connection_attempts
   where telegram_user_id=p_telegram_user_id and attempted_at > now()-interval '15 minutes';
  if v_attempts > 5 then raise exception 'Too many attempts. Please wait 15 minutes and request a new code.'; end if;
  if p_code is null or p_code !~ '^[0-9]{10}$' then raise exception 'Invalid or expired access code.'; end if;
  select * into v_code from public.admin_bot_access_codes
   where code_hash=encode(extensions.digest(p_code,'sha256'),'hex') and used_at is null and expires_at>now()
   order by created_at desc limit 1 for update;
  if not found then raise exception 'Invalid, expired, or already-used access code.'; end if;
  if exists(select 1 from public.admin_bot_telegram_links where telegram_user_id=p_telegram_user_id and status='active') then
    raise exception 'This Telegram account already has active administrator access.';
  end if;
  if exists(select 1 from public.admin_bot_connection_requests where telegram_user_id=p_telegram_user_id and status='pending') then
    raise exception 'A connection request from this Telegram account is already pending.';
  end if;
  update public.admin_bot_access_codes set used_at=now() where id=v_code.id;
  if v_code.user_id=v_owner_id then
    insert into public.admin_bot_telegram_links(user_id,telegram_user_id,telegram_username,status,linked_at,revoked_at)
    values(v_code.user_id,p_telegram_user_id,nullif(regexp_replace(coalesce(p_telegram_username,''),'^@',''),''),'active',now(),null)
    on conflict(user_id) do update set telegram_user_id=excluded.telegram_user_id,
      telegram_username=excluded.telegram_username,status='active',linked_at=now(),revoked_at=null;
    insert into public.admin_bot_permissions(user_id,permission_key,granted_by)
    select v_owner_id,permission_key,v_owner_id from unnest(v_permissions) as permission_key
    on conflict(user_id,permission_key) do nothing;
    insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
    values(v_owner_id,v_owner_id,'admin_bot_owner_connected',
      jsonb_build_object('telegram_user_id',p_telegram_user_id,'telegram_username',p_telegram_username));
    return jsonb_build_object('success',true,'status','active','owner',true);
  end if;
  insert into public.admin_bot_connection_requests(access_code_id,user_id,telegram_user_id,telegram_username,telegram_first_name,telegram_last_name)
  values(v_code.id,v_code.user_id,p_telegram_user_id,
    nullif(regexp_replace(coalesce(p_telegram_username,''),'^@',''), ''),
    nullif(btrim(coalesce(p_telegram_first_name,'')),''),nullif(btrim(coalesce(p_telegram_last_name,'')),''))
  returning id into v_request_id;
  return jsonb_build_object('success',true,'request_id',v_request_id,'status','pending');
end;
$function$;
