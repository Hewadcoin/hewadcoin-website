-- Bot-scoped private admin access for Control Bot and AI Bot.
-- Employee Bot remains a public member bot and does not use these tables.
create table if not exists public.hewad_bot_access_codes (
 id uuid primary key default gen_random_uuid(), bot_key text not null check(bot_key in('control','ai')),
 user_id uuid not null references auth.users(id) on delete cascade, code_hash text not null unique,
 expires_at timestamptz not null, used_at timestamptz, created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists hewad_bot_codes_user_bot on public.hewad_bot_access_codes(user_id,bot_key,created_at desc);
create table if not exists public.hewad_bot_connection_requests (
 id uuid primary key default gen_random_uuid(), access_code_id uuid not null unique references public.hewad_bot_access_codes(id),
 bot_key text not null check(bot_key in('control','ai')), user_id uuid not null references auth.users(id) on delete cascade,
 telegram_user_id bigint not null, telegram_username text, telegram_first_name text, telegram_last_name text,
 status text not null default 'pending' check(status in('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid references auth.users(id)
);
create unique index if not exists hewad_bot_one_pending_per_telegram on public.hewad_bot_connection_requests(bot_key,telegram_user_id) where status='pending';
create table if not exists public.hewad_bot_telegram_links (
 bot_key text not null check(bot_key in('control','ai')), user_id uuid not null references auth.users(id) on delete cascade,
 telegram_user_id bigint not null, telegram_username text, status text not null default 'active' check(status in('active','revoked')),
 linked_at timestamptz not null default now(), revoked_at timestamptz, primary key(bot_key,user_id), unique(bot_key,telegram_user_id)
);
create table if not exists public.hewad_bot_permissions (
 bot_key text not null check(bot_key in('control','ai')), user_id uuid not null references auth.users(id) on delete cascade,
 permission_key text not null check(permission_key in('dashboard','all_users','user_management','deposit_management','withdraw_management','staking_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings')),
 granted_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 primary key(bot_key,user_id,permission_key)
);
create table if not exists public.hewad_bot_action_confirmations (
 id uuid primary key default gen_random_uuid(), telegram_user_id bigint not null, user_id uuid not null references auth.users(id) on delete cascade,
 bot_key text not null default 'ai' check(bot_key='ai'), action_key text not null check(action_key in('kyc_review','account_status')),
 payload jsonb not null default '{}'::jsonb, code_hash text not null, expires_at timestamptz not null default now()+interval '3 minutes',
 consumed_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists hewad_bot_action_confirmations_lookup on public.hewad_bot_action_confirmations(telegram_user_id,expires_at desc);
alter table public.hewad_bot_access_codes enable row level security;
alter table public.hewad_bot_connection_requests enable row level security;
alter table public.hewad_bot_telegram_links enable row level security;
alter table public.hewad_bot_permissions enable row level security;
alter table public.hewad_bot_action_confirmations enable row level security;
revoke all on public.hewad_bot_access_codes,public.hewad_bot_connection_requests,public.hewad_bot_telegram_links,public.hewad_bot_permissions,public.hewad_bot_action_confirmations from anon,authenticated;

create or replace function public.hewad_bot_generate_code(p_user_id uuid,p_bot_key text)
returns table(access_code text,expires_at timestamptz) language plpgsql security definer set search_path=''
as $$
declare v_code text; v_expiry timestamptz:=now()+interval '1 minute';
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can generate Bot Access Codes.' using errcode='42501'; end if;
 if p_bot_key not in('control','ai') then raise exception 'Invalid bot selection.'; end if;
 if p_user_id is null or not exists(select 1 from auth.users where id=p_user_id) then raise exception 'Website user not found.'; end if;
 update public.hewad_bot_access_codes set used_at=coalesce(used_at,now()) where user_id=p_user_id and bot_key=p_bot_key and used_at is null;
 loop
  v_code:=((mod(('x'||substr(encode(extensions.gen_random_bytes(16),'hex'),1,15))::bit(60)::bigint,9000000000)+1000000000)::bigint)::text;
  exit when not exists(select 1 from public.hewad_bot_access_codes where code_hash=encode(extensions.digest(v_code,'sha256'),'hex'));
 end loop;
 insert into public.hewad_bot_access_codes(bot_key,user_id,code_hash,expires_at,created_by) values(p_bot_key,p_user_id,encode(extensions.digest(v_code,'sha256'),'hex'),v_expiry,auth.uid());
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(auth.uid(),p_user_id,'hewad_bot_access_code_generated',jsonb_build_object('bot_key',p_bot_key,'expires_at',v_expiry,'code_last_four',right(v_code,4)));
 return query select v_code,v_expiry;
end $$;

create or replace function public.hewad_bot_submit_connection(p_bot_key text,p_code text,p_telegram_user_id bigint,p_telegram_username text default null,p_telegram_first_name text default null,p_telegram_last_name text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_code public.hewad_bot_access_codes%rowtype; v_request_id uuid; v_attempts integer; v_owner_id constant uuid:='2d92f1b7-5134-4026-837f-fb3056923a04';
 v_permissions text[]:=array['dashboard','all_users','user_management','deposit_management','withdraw_management','staking_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings'];
begin
 if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
 if p_telegram_user_id is null or p_telegram_user_id<=0 then raise exception 'Invalid Telegram identity.'; end if;
 insert into public.admin_bot_connection_attempts(telegram_user_id) values(p_telegram_user_id);
 select count(*) into v_attempts from public.admin_bot_connection_attempts where telegram_user_id=p_telegram_user_id and attempted_at>now()-interval '15 minutes';
 if v_attempts>5 then raise exception 'Too many attempts. Wait 15 minutes.'; end if;
 if p_code is null or p_code !~ '^[0-9]{10}$' then raise exception 'Invalid or expired code.'; end if;
 select * into v_code from public.hewad_bot_access_codes where bot_key=p_bot_key and code_hash=encode(extensions.digest(p_code,'sha256'),'hex') and used_at is null and expires_at>now() order by created_at desc limit 1 for update;
 if not found then raise exception 'Invalid, expired, or already-used code.'; end if;
 if exists(select 1 from public.hewad_bot_telegram_links where bot_key=p_bot_key and telegram_user_id=p_telegram_user_id and status='active') then raise exception 'This Telegram account already has active access to this bot.'; end if;
 if exists(select 1 from public.hewad_bot_connection_requests where bot_key=p_bot_key and telegram_user_id=p_telegram_user_id and status='pending') then raise exception 'A connection request is already pending.'; end if;
 update public.hewad_bot_access_codes set used_at=now() where id=v_code.id;
 if v_code.user_id=v_owner_id then
  insert into public.hewad_bot_telegram_links(bot_key,user_id,telegram_user_id,telegram_username,status) values(p_bot_key,v_owner_id,p_telegram_user_id,nullif(regexp_replace(coalesce(p_telegram_username,''),'^@',''),''),'active')
  on conflict(bot_key,user_id) do update set telegram_user_id=excluded.telegram_user_id,telegram_username=excluded.telegram_username,status='active',linked_at=now(),revoked_at=null;
  insert into public.hewad_bot_permissions(bot_key,user_id,permission_key,granted_by) select p_bot_key,v_owner_id,x,v_owner_id from unnest(v_permissions) x on conflict do nothing;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(v_owner_id,v_owner_id,'hewad_bot_owner_connected',jsonb_build_object('bot_key',p_bot_key,'telegram_user_id',p_telegram_user_id));
  return jsonb_build_object('success',true,'status','active','owner',true,'bot_key',p_bot_key);
 end if;
 insert into public.hewad_bot_connection_requests(access_code_id,bot_key,user_id,telegram_user_id,telegram_username,telegram_first_name,telegram_last_name)
 values(v_code.id,p_bot_key,v_code.user_id,p_telegram_user_id,nullif(regexp_replace(coalesce(p_telegram_username,''),'^@',''),''),nullif(btrim(coalesce(p_telegram_first_name,'')),''),nullif(btrim(coalesce(p_telegram_last_name,'')),'')) returning id into v_request_id;
 return jsonb_build_object('success',true,'status','pending','request_id',v_request_id,'bot_key',p_bot_key);
end $$;

create or replace function public.hewad_bot_list_requests(p_bot_key text)
returns table(request_id uuid,bot_key text,user_id uuid,full_name text,email text,telegram_user_id bigint,telegram_username text,telegram_first_name text,telegram_last_name text,created_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can review Bot requests.' using errcode='42501'; end if;
 if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
 return query select r.id,r.bot_key,r.user_id,concat_ws(' ',p.first_name,p.last_name)::text,u.email::text,r.telegram_user_id,r.telegram_username,r.telegram_first_name,r.telegram_last_name,r.created_at
 from public.hewad_bot_connection_requests r join auth.users u on u.id=r.user_id left join public.profiles p on p.id=r.user_id where r.bot_key=p_bot_key and r.status='pending' order by r.created_at;
end $$;

create or replace function public.hewad_bot_review_request(p_request_id uuid,p_decision text,p_permissions text[],p_bot_key text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_request public.hewad_bot_connection_requests%rowtype; v_key text;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can approve or reject Bot requests.' using errcode='42501'; end if;
 if p_bot_key not in('control','ai') or p_decision not in('approved','rejected') then raise exception 'Invalid review decision.'; end if;
 select * into v_request from public.hewad_bot_connection_requests where id=p_request_id and bot_key=p_bot_key and status='pending' for update;
 if not found then raise exception 'Pending request not found.'; end if;
 if p_decision='approved' then
  if coalesce(cardinality(p_permissions),0)=0 then raise exception 'Choose at least one permission.'; end if;
  foreach v_key in array p_permissions loop
   if v_key not in('dashboard','all_users','user_management','deposit_management','withdraw_management','staking_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings') then raise exception 'Invalid or protected bot permission: %',v_key; end if;
  end loop;
  insert into public.hewad_bot_telegram_links(bot_key,user_id,telegram_user_id,telegram_username,status) values(p_bot_key,v_request.user_id,v_request.telegram_user_id,v_request.telegram_username,'active')
  on conflict(bot_key,user_id) do update set telegram_user_id=excluded.telegram_user_id,telegram_username=excluded.telegram_username,status='active',linked_at=now(),revoked_at=null;
  delete from public.hewad_bot_permissions where bot_key=p_bot_key and user_id=v_request.user_id;
  insert into public.hewad_bot_permissions(bot_key,user_id,permission_key,granted_by) select p_bot_key,v_request.user_id,x,auth.uid() from unnest(p_permissions) x;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(auth.uid(),v_request.user_id,'hewad_bot_connection_approved',jsonb_build_object('request_id',v_request.id,'bot_key',p_bot_key,'telegram_user_id',v_request.telegram_user_id,'permissions',p_permissions));
 else
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(auth.uid(),v_request.user_id,'hewad_bot_connection_rejected',jsonb_build_object('request_id',v_request.id,'bot_key',p_bot_key,'telegram_user_id',v_request.telegram_user_id));
 end if;
 update public.hewad_bot_connection_requests set status=p_decision,reviewed_at=now(),reviewed_by=auth.uid() where id=v_request.id;
end $$;

create or replace function public.hewad_bot_list_connections(p_bot_key text)
returns table(bot_key text,user_id uuid,full_name text,email text,telegram_user_id bigint,telegram_username text,status text,linked_at timestamptz,permissions text[])
language plpgsql stable security definer set search_path=''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can view Bot connections.' using errcode='42501'; end if;
 if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
 return query select l.bot_key,l.user_id,concat_ws(' ',p.first_name,p.last_name)::text,u.email::text,l.telegram_user_id,l.telegram_username,l.status,l.linked_at,
 coalesce(array(select bp.permission_key from public.hewad_bot_permissions bp where bp.bot_key=l.bot_key and bp.user_id=l.user_id order by bp.permission_key),array[]::text[])
 from public.hewad_bot_telegram_links l join auth.users u on u.id=l.user_id left join public.profiles p on p.id=l.user_id where l.bot_key=p_bot_key order by l.linked_at desc;
end $$;

create or replace function public.hewad_bot_revoke_connection(p_user_id uuid,p_bot_key text)
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can revoke Bot access.' using errcode='42501'; end if;
 if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
 update public.hewad_bot_telegram_links set status='revoked',revoked_at=now() where user_id=p_user_id and bot_key=p_bot_key and status='active';
 if not found then raise exception 'Active Bot connection not found.'; end if;
 delete from public.hewad_bot_permissions where user_id=p_user_id and bot_key=p_bot_key;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(auth.uid(),p_user_id,'hewad_bot_connection_revoked',jsonb_build_object('bot_key',p_bot_key));
end $$;

create or replace function public.hewad_bot_check_access(p_bot_key text,p_telegram_user_id bigint)
returns jsonb language sql stable security definer set search_path=''
as $$
 select case when l.user_id is null then jsonb_build_object('active',false) else jsonb_build_object('active',true,'user_id',l.user_id,'bot_key',l.bot_key,
 'permissions',coalesce((select jsonb_agg(bp.permission_key order by bp.permission_key) from public.hewad_bot_permissions bp where bp.user_id=l.user_id and bp.bot_key=l.bot_key),'[]'::jsonb)) end
 from (select 1) seed left join public.hewad_bot_telegram_links l on l.telegram_user_id=p_telegram_user_id and l.bot_key=p_bot_key and l.status='active';
$$;

create or replace function public.hewad_bot_admin_report(p_telegram_user_id bigint,p_bot_key text,p_action text,p_from timestamptz default date_trunc('day',now()),p_to timestamptz default now())
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user_id uuid; v_permission text; v_result jsonb; v_from timestamptz:=coalesce(p_from,date_trunc('day',now())); v_to timestamptz:=coalesce(p_to,now());
begin
 select l.user_id into v_user_id from public.hewad_bot_telegram_links l where l.telegram_user_id=p_telegram_user_id and l.bot_key=p_bot_key and l.status='active';
 if v_user_id is null then raise exception 'Active bot administrator connection required.' using errcode='42501'; end if;
 v_permission:=case p_action when 'deposits' then 'deposit_management' when 'withdrawals' then 'withdraw_management' when 'registrations' then 'user_management' when 'staking' then 'staking_management' when 'mining' then 'mining_management' when 'referrals' then 'referral_management' when 'gifts' then 'gift_management' when 'kyc' then 'kyc_management' when 'dashboard' then 'dashboard' else null end;
 if v_permission is null or not exists(select 1 from public.hewad_bot_permissions bp where bp.user_id=v_user_id and bp.bot_key=p_bot_key and (bp.permission_key=v_permission or (bp.permission_key='all_users' and v_permission='user_management'))) then raise exception 'Required bot permission is missing.' using errcode='42501'; end if;
 if v_to<=v_from or v_to-v_from>interval '366 days' then raise exception 'Invalid report date range.'; end if;
 if p_action='deposits' then
  select jsonb_build_object('count',(select count(*) from public.deposit_requests where created_at>=v_from and created_at<v_to),'credited_amount',coalesce((select sum(amount) from public.deposit_requests where created_at>=v_from and created_at<v_to and (status in('approved','completed','confirmed','credited') or credited_at is not null)),0),'by_status',coalesce((select jsonb_object_agg(status,n) from(select status,count(*) n from public.deposit_requests where created_at>=v_from and created_at<v_to group by status) q),'{}'::jsonb)) into v_result;
 elsif p_action='withdrawals' then
  select jsonb_build_object('count',(select count(*) from public.withdrawal_requests where created_at>=v_from and created_at<v_to),'requested_amount',coalesce((select sum(amount) from public.withdrawal_requests where created_at>=v_from and created_at<v_to),0),'net_amount',coalesce((select sum(net_amount) from public.withdrawal_requests where created_at>=v_from and created_at<v_to),0),'by_status',coalesce((select jsonb_object_agg(status,n) from(select status,count(*) n from public.withdrawal_requests where created_at>=v_from and created_at<v_to group by status) q),'{}'::jsonb)) into v_result;
 elsif p_action='registrations' then select jsonb_build_object('new_users',count(*)) into v_result from public.profiles where created_at>=v_from and created_at<v_to;
 elsif p_action='staking' then
  select jsonb_build_object('positions',(select count(*) from public.staking_positions where started_at>=v_from and started_at<v_to and deleted_at is null),'active_positions',(select count(*) from public.staking_positions where status='active' and deleted_at is null),'total_active_principal',coalesce((select sum(principal) from public.staking_positions where status in('active','pending','unlock_requested','blocked') and deleted_at is null),0),'by_status',coalesce((select jsonb_object_agg(status,n) from(select status,count(*) n from public.staking_positions where started_at>=v_from and started_at<v_to and deleted_at is null group by status) q),'{}'::jsonb)) into v_result;
 elsif p_action='mining' then select jsonb_build_object('users',count(distinct user_id),'clicks',coalesce(sum(clicks_count),0),'reward_HDC',coalesce(sum(reward_total),0)) into v_result from public.mining_daily_stats where mining_date>=v_from::date and mining_date<=v_to::date;
 elsif p_action='referrals' then select jsonb_build_object('commissions',(select count(*) from public.simple_referral_commissions where created_at>=v_from and created_at<v_to),'total_commission',coalesce((select sum(commission_amount) from public.simple_referral_commissions where created_at>=v_from and created_at<v_to),0),'by_level',coalesce((select jsonb_object_agg(level,n) from(select level,count(*) n from public.simple_referral_commissions where created_at>=v_from and created_at<v_to group by level) q),'{}'::jsonb)) into v_result;
 elsif p_action='gifts' then select jsonb_build_object('claims',(select count(*) from public.gift_claims where created_at>=v_from and created_at<v_to),'total_reward',coalesce((select sum(amount) from public.gift_claims where created_at>=v_from and created_at<v_to),0),'by_asset',coalesce((select jsonb_object_agg(asset,n) from(select asset,count(*) n from public.gift_claims where created_at>=v_from and created_at<v_to group by asset) q),'{}'::jsonb)) into v_result;
 elsif p_action='kyc' then select jsonb_build_object('applications',count(*),'pending',count(*) filter(where status='pending'),'approved',count(*) filter(where status='approved'),'rejected',count(*) filter(where status='rejected')) into v_result from public.kyc_applications where created_at>=v_from and created_at<v_to;
 elsif p_action='dashboard' then select jsonb_build_object('new_users',(select count(*) from public.profiles where created_at>=v_from and created_at<v_to),'deposits',(select count(*) from public.deposit_requests where created_at>=v_from and created_at<v_to),'withdrawals',(select count(*) from public.withdrawal_requests where created_at>=v_from and created_at<v_to),'pending_deposits',(select count(*) from public.deposit_requests where status='pending'),'pending_withdrawals',(select count(*) from public.withdrawal_requests where status in('pending','approved')),'active_staking_positions',(select count(*) from public.staking_positions where status='active' and deleted_at is null),'active_staked_HDC',(select coalesce(sum(principal),0) from public.staking_positions where status='active' and asset in('HDC','HWC') and deleted_at is null)) into v_result;
 end if;
 return jsonb_build_object('action',p_action,'from',v_from,'to',v_to,'data',coalesce(v_result,'{}'::jsonb));
end $$;

create or replace function public.hewad_bot_admin_query(p_telegram_user_id bigint,p_bot_key text,p_action text,p_search text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user_id uuid; v_search text:=nullif(btrim(coalesce(p_search,'')),''); v_result jsonb;
begin
 select l.user_id into v_user_id from public.hewad_bot_telegram_links l where l.telegram_user_id=p_telegram_user_id and l.bot_key=p_bot_key and l.status='active';
 if v_user_id is null then raise exception 'Active bot administrator connection required.' using errcode='42501'; end if;
 if p_action='users' then
  if not exists(select 1 from public.hewad_bot_permissions bp where bp.user_id=v_user_id and bp.bot_key=p_bot_key and bp.permission_key in('user_management','all_users')) then raise exception 'User Management permission required.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v_result from(
   select p.id,p.first_name,p.last_name,p.username,u.email,p.mobile_number,p.referral_code,p.card_number,p.account_status,p.kyc_status,p.created_at,coalesce(w.balance_hwc,0) hdc_balance,coalesce(w.staked_hwc,0) staked_hdc
   from public.profiles p join auth.users u on u.id=p.id left join public.wallets w on w.user_id=p.id
   where v_search is null or concat_ws(' ',p.first_name,p.last_name) ilike '%'||v_search||'%' or coalesce(p.username,'') ilike '%'||v_search||'%' or coalesce(u.email,'') ilike '%'||v_search||'%' or coalesce(p.referral_code,'') ilike '%'||v_search||'%' or p.id::text=v_search
   order by p.created_at desc limit 10)x;
  return jsonb_build_object('action','users','items',v_result);
 elsif p_action='kyc' then
  if not exists(select 1 from public.hewad_bot_permissions bp where bp.user_id=v_user_id and bp.bot_key=p_bot_key and bp.permission_key='kyc_management') then raise exception 'KYC Management permission required.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at),'[]'::jsonb) into v_result from(
   select k.id,k.user_id,k.first_name,k.last_name,k.country,k.province,k.district,k.document_type,k.status,k.created_at,u.email from public.kyc_applications k join auth.users u on u.id=k.user_id where k.status='pending' order by k.created_at asc limit 10)x;
  return jsonb_build_object('action','kyc','items',v_result);
 elsif p_action='withdrawals' then
  if not exists(select 1 from public.hewad_bot_permissions bp where bp.user_id=v_user_id and bp.bot_key=p_bot_key and bp.permission_key='withdraw_management') then raise exception 'Withdraw Management permission required.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at),'[]'::jsonb) into v_result from(
   select wr.id,wr.user_id,wr.asset,wr.amount,wr.status,wr.network,wr.created_at,p.first_name,p.last_name,u.email from public.withdrawal_requests wr join public.profiles p on p.id=wr.user_id join auth.users u on u.id=wr.user_id where wr.status in('pending','approved') order by wr.created_at asc limit 20)x;
  return jsonb_build_object('action','withdrawals','items',v_result);
 else raise exception 'Unknown bot query.'; end if;
end $$;

create or replace function public.hewad_bot_prepare_action(p_telegram_user_id bigint,p_action text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user_id uuid; v_permission text; v_code text; v_payload jsonb:=coalesce(p_payload,'{}'::jsonb); v_target uuid;
begin
 select l.user_id into v_user_id from public.hewad_bot_telegram_links l where l.telegram_user_id=p_telegram_user_id and l.bot_key='ai' and l.status='active';
 if v_user_id is null then raise exception 'Active AI Bot administrator connection required.' using errcode='42501'; end if;
 v_permission:=case p_action when 'kyc_review' then 'kyc_management' when 'account_status' then 'user_management' else null end;
 if v_permission is null or not exists(select 1 from public.hewad_bot_permissions bp where bp.user_id=v_user_id and bp.bot_key='ai' and bp.permission_key=v_permission) then raise exception 'This action is not permitted.' using errcode='42501'; end if;
 if p_action='kyc_review' then
  if (v_payload->>'decision') not in('approved','rejected') then raise exception 'Invalid KYC decision.'; end if;
  if not exists(select 1 from public.kyc_applications where id=(v_payload->>'request_id')::uuid and status='pending') then raise exception 'Pending KYC application not found.'; end if;
 elsif p_action='account_status' then
  if (v_payload->>'status') not in('active','suspended') then raise exception 'Invalid account status.'; end if;
  v_target:=(v_payload->>'user_id')::uuid;
  if v_target='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid or not exists(select 1 from public.profiles where id=v_target) then raise exception 'Target account not found or protected.'; end if;
 end if;
 update public.hewad_bot_action_confirmations set consumed_at=coalesce(consumed_at,now()) where telegram_user_id=p_telegram_user_id and consumed_at is null;
 loop
  v_code:=((mod(('x'||substr(encode(extensions.gen_random_bytes(8),'hex'),1,12))::bit(48)::bigint,900000)+100000)::bigint)::text;
  exit when not exists(select 1 from public.hewad_bot_action_confirmations where code_hash=encode(extensions.digest(v_code,'sha256'),'hex'));
 end loop;
 insert into public.hewad_bot_action_confirmations(telegram_user_id,user_id,bot_key,action_key,payload,code_hash,expires_at)
 values(p_telegram_user_id,v_user_id,'ai',p_action,v_payload,encode(extensions.digest(v_code,'sha256'),'hex'),now()+interval '3 minutes');
 return jsonb_build_object('prepared',true,'confirmation_code',v_code,'expires_in_seconds',180,'action',p_action);
end $$;

create or replace function public.hewad_bot_confirm_action(p_telegram_user_id bigint,p_code text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_action public.hewad_bot_action_confirmations%rowtype; v_permission text; v_target uuid; v_decision text;
begin
 if p_code is null or p_code !~ '^[0-9]{6}$' then raise exception 'Enter the six-digit confirmation code.'; end if;
 select * into v_action from public.hewad_bot_action_confirmations where telegram_user_id=p_telegram_user_id and bot_key='ai' and code_hash=encode(extensions.digest(p_code,'sha256'),'hex') and consumed_at is null and expires_at>now() order by created_at desc limit 1 for update;
 if not found then raise exception 'Confirmation code invalid or expired.'; end if;
 if not exists(select 1 from public.hewad_bot_telegram_links where bot_key='ai' and user_id=v_action.user_id and telegram_user_id=p_telegram_user_id and status='active') then raise exception 'AI Bot access has been revoked.'; end if;
 v_permission:=case v_action.action_key when 'kyc_review' then 'kyc_management' when 'account_status' then 'user_management' else null end;
 if v_permission is null or not exists(select 1 from public.hewad_bot_permissions where bot_key='ai' and user_id=v_action.user_id and permission_key=v_permission) then raise exception 'Required permission was revoked.'; end if;
 update public.hewad_bot_action_confirmations set consumed_at=now() where id=v_action.id;
 if v_action.action_key='kyc_review' then
  v_target:=(v_action.payload->>'request_id')::uuid; v_decision:=v_action.payload->>'decision';
  update public.kyc_applications set status=v_decision,rejection_reason=case when v_decision='rejected' then coalesce(nullif(left(v_action.payload->>'note',1000),''),'Rejected by an authorized HEWAD COIN administrator.') else null end,reviewed_by=v_action.user_id,reviewed_at=now(),updated_at=now() where id=v_target and status='pending';
  if not found then raise exception 'KYC application is no longer pending.'; end if;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) select v_action.user_id,k.user_id,'kyc_'||v_decision,jsonb_build_object('application_id',k.id,'decision',v_decision,'source','hewad_ai_telegram') from public.kyc_applications k where k.id=v_target;
  return jsonb_build_object('success',true,'action','kyc_review','status',v_decision,'request_id',v_target);
 elsif v_action.action_key='account_status' then
  v_target:=(v_action.payload->>'user_id')::uuid; v_decision:=v_action.payload->>'status';
  update public.profiles set account_status=v_decision,updated_at=now() where id=v_target and id<>'2d92f1b7-5134-4026-837f-fb3056923a04'::uuid;
  if not found then raise exception 'Account could not be updated.'; end if;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(v_action.user_id,v_target,'account_status_'||v_decision,jsonb_build_object('source','hewad_ai_telegram'));
  return jsonb_build_object('success',true,'action','account_status','status',v_decision,'user_id',v_target);
 end if;
 raise exception 'Unsupported action.';
end $$;

create or replace function public.admin_bot_notification_targets(p_permission text,p_owner_only boolean default false)
returns table(user_id uuid,telegram_user_id bigint) language sql stable security definer set search_path=''
as $$
 select l.user_id,l.telegram_user_id from public.hewad_bot_telegram_links l
 where l.bot_key='control' and l.status='active' and
 ((p_owner_only and l.user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid) or
  (not p_owner_only and exists(select 1 from public.hewad_bot_permissions bp where bp.bot_key='control' and bp.user_id=l.user_id and bp.permission_key=p_permission)));
$$;

revoke all on function public.hewad_bot_generate_code(uuid,text) from public,anon;
revoke all on function public.hewad_bot_submit_connection(text,text,bigint,text,text,text) from public,anon,authenticated;
revoke all on function public.hewad_bot_list_requests(text) from public,anon;
revoke all on function public.hewad_bot_review_request(uuid,text,text[],text) from public,anon;
revoke all on function public.hewad_bot_list_connections(text) from public,anon;
revoke all on function public.hewad_bot_revoke_connection(uuid,text) from public,anon;
revoke all on function public.hewad_bot_check_access(text,bigint) from public,anon,authenticated;
revoke all on function public.hewad_bot_admin_report(bigint,text,text,timestamptz,timestamptz) from public,anon,authenticated;
revoke all on function public.hewad_bot_admin_query(bigint,text,text,text) from public,anon,authenticated;
revoke all on function public.hewad_bot_prepare_action(bigint,text,jsonb) from public,anon,authenticated;
revoke all on function public.hewad_bot_confirm_action(bigint,text) from public,anon,authenticated;
grant execute on function public.hewad_bot_generate_code(uuid,text) to authenticated;
grant execute on function public.hewad_bot_submit_connection(text,text,bigint,text,text,text) to service_role;
grant execute on function public.hewad_bot_list_requests(text) to authenticated,service_role;
grant execute on function public.hewad_bot_review_request(uuid,text,text[],text) to authenticated,service_role;
grant execute on function public.hewad_bot_list_connections(text) to authenticated,service_role;
grant execute on function public.hewad_bot_revoke_connection(uuid,text) to authenticated,service_role;
grant execute on function public.hewad_bot_check_access(text,bigint) to service_role;
grant execute on function public.hewad_bot_admin_report(bigint,text,text,timestamptz,timestamptz) to service_role;
grant execute on function public.hewad_bot_admin_query(bigint,text,text,text) to service_role;
grant execute on function public.hewad_bot_prepare_action(bigint,text,jsonb) to service_role;
grant execute on function public.hewad_bot_confirm_action(bigint,text) to service_role;
