create table if not exists public.admin_bot_access_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_bot_connection_requests (
  id uuid primary key default gen_random_uuid(),
  access_code_id uuid not null references public.admin_bot_access_codes(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  telegram_user_id bigint not null,
  telegram_username text,
  telegram_first_name text,
  telegram_last_name text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  unique (access_code_id)
);
create unique index if not exists admin_bot_one_pending_per_telegram
on public.admin_bot_connection_requests(telegram_user_id) where status = 'pending';

create table if not exists public.admin_bot_telegram_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  telegram_user_id bigint not null unique,
  telegram_username text,
  status text not null default 'active' check (status in ('active','revoked')),
  linked_at timestamptz not null default now(),
  revoked_at timestamptz
);
create table if not exists public.admin_bot_connection_attempts (
  id bigint generated always as identity primary key,
  telegram_user_id bigint not null,
  attempted_at timestamptz not null default now()
);
create index if not exists admin_bot_attempts_lookup
on public.admin_bot_connection_attempts(telegram_user_id, attempted_at desc);

alter table public.admin_bot_access_codes enable row level security;
alter table public.admin_bot_connection_requests enable row level security;
alter table public.admin_bot_telegram_links enable row level security;
alter table public.admin_bot_connection_attempts enable row level security;
revoke all on public.admin_bot_access_codes from anon, authenticated;
revoke all on public.admin_bot_connection_requests from anon, authenticated;
revoke all on public.admin_bot_telegram_links from anon, authenticated;
revoke all on public.admin_bot_connection_attempts from anon, authenticated;

create or replace function public.admin_bot_generate_code(p_user_id uuid)
returns table(access_code text, expires_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_code text; v_expiry timestamptz := now() + interval '10 minutes'; v_user_exists boolean;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can generate Bot Access Codes.' using errcode='42501'; end if;
 if p_user_id is null or p_user_id = '2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then raise exception 'Choose a valid staff account.'; end if;
 select exists(select 1 from auth.users where id=p_user_id) into v_user_exists;
 if not v_user_exists then raise exception 'Website user not found.'; end if;
 update public.admin_bot_access_codes set used_at=coalesce(used_at,now()) where user_id=p_user_id and used_at is null;
 loop
  v_code := ((mod(('x'||substr(encode(extensions.gen_random_bytes(16),'hex'),1,15))::bit(60)::bigint,9000000000)+1000000000)::bigint)::text;
  exit when not exists(select 1 from public.admin_bot_access_codes where code_hash=encode(extensions.digest(v_code,'sha256'),'hex'));
 end loop;
 insert into public.admin_bot_access_codes(user_id,code_hash,expires_at,created_by)
 values(p_user_id,encode(extensions.digest(v_code,'sha256'),'hex'),v_expiry,(select auth.uid()));
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 values((select auth.uid()),p_user_id,'admin_bot_access_code_generated',jsonb_build_object('expires_at',v_expiry,'code_last_four',right(v_code,4)));
 return query select v_code,v_expiry;
end;
$$;

create or replace function public.admin_bot_submit_connection(
 p_code text,p_telegram_user_id bigint,p_telegram_username text default null,
 p_telegram_first_name text default null,p_telegram_last_name text default null
) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_code public.admin_bot_access_codes%rowtype; v_request_id uuid; v_attempts integer;
begin
 if p_telegram_user_id is null or p_telegram_user_id<=0 then raise exception 'Invalid Telegram identity.'; end if;
 insert into public.admin_bot_connection_attempts(telegram_user_id) values(p_telegram_user_id);
 select count(*) into v_attempts from public.admin_bot_connection_attempts
 where telegram_user_id=p_telegram_user_id and attempted_at>now()-interval '15 minutes';
 if v_attempts>5 then raise exception 'Too many attempts. Please wait 15 minutes and request a new code.'; end if;
 if p_code is null or p_code !~ '^[0-9]{10}$' then raise exception 'Invalid or expired access code.'; end if;
 select * into v_code from public.admin_bot_access_codes
 where code_hash=encode(extensions.digest(p_code,'sha256'),'hex') and used_at is null and expires_at>now()
 order by created_at desc limit 1 for update;
 if not found then raise exception 'Invalid, expired, or already-used access code.'; end if;
 if exists(select 1 from public.admin_bot_telegram_links where telegram_user_id=p_telegram_user_id and status='active') then raise exception 'This Telegram account already has active administrator access.'; end if;
 if exists(select 1 from public.admin_bot_connection_requests where telegram_user_id=p_telegram_user_id and status='pending') then raise exception 'A connection request from this Telegram account is already pending.'; end if;
 update public.admin_bot_access_codes set used_at=now() where id=v_code.id;
 insert into public.admin_bot_connection_requests(access_code_id,user_id,telegram_user_id,telegram_username,telegram_first_name,telegram_last_name)
 values(v_code.id,v_code.user_id,p_telegram_user_id,nullif(regexp_replace(coalesce(p_telegram_username,''),'^@',''),''),nullif(btrim(coalesce(p_telegram_first_name,'')),''),nullif(btrim(coalesce(p_telegram_last_name,'')),'')) returning id into v_request_id;
 return jsonb_build_object('success',true,'request_id',v_request_id,'status','pending');
end;
$$;

create or replace function public.admin_bot_list_requests()
returns table(request_id uuid,user_id uuid,full_name text,email text,telegram_user_id bigint,telegram_username text,telegram_first_name text,telegram_last_name text,created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can review Bot connection requests.' using errcode='42501'; end if;
 return query select r.id,r.user_id,concat_ws(' ',p.first_name,p.last_name)::text,u.email::text,r.telegram_user_id,r.telegram_username,r.telegram_first_name,r.telegram_last_name,r.created_at
 from public.admin_bot_connection_requests r join auth.users u on u.id=r.user_id left join public.profiles p on p.id=r.user_id
 where r.status='pending' order by r.created_at asc;
end;
$$;

create or replace function public.admin_bot_review_request(p_request_id uuid,p_decision text,p_permissions text[] default array[]::text[])
returns void language plpgsql security definer set search_path = ''
as $$
declare v_request public.admin_bot_connection_requests%rowtype; v_key text;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can approve or reject Bot connections.' using errcode='42501'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'Invalid review decision.'; end if;
 select * into v_request from public.admin_bot_connection_requests where id=p_request_id and status='pending' for update;
 if not found then raise exception 'Pending connection request not found.'; end if;
 if p_decision='approved' then
  if p_permissions is null or cardinality(p_permissions)=0 then raise exception 'Select at least one administrator permission before approval.'; end if;
  foreach v_key in array p_permissions loop
   if v_key not in ('dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management','send_hdc','staking_management','position_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings') then
    raise exception 'Invalid or protected permission: %',v_key;
   end if;
  end loop;
  perform public.admin_mgmt_add_admin(v_request.user_id,p_permissions);
  insert into public.admin_bot_telegram_links(user_id,telegram_user_id,telegram_username,status,linked_at,revoked_at)
  values(v_request.user_id,v_request.telegram_user_id,v_request.telegram_username,'active',now(),null)
  on conflict(user_id) do update set telegram_user_id=excluded.telegram_user_id,telegram_username=excluded.telegram_username,status='active',linked_at=now(),revoked_at=null;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values((select auth.uid()),v_request.user_id,'admin_bot_connection_approved',jsonb_build_object('request_id',v_request.id,'telegram_user_id',v_request.telegram_user_id,'permissions',p_permissions));
 else
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values((select auth.uid()),v_request.user_id,'admin_bot_connection_rejected',jsonb_build_object('request_id',v_request.id,'telegram_user_id',v_request.telegram_user_id));
 end if;
 update public.admin_bot_connection_requests set status=p_decision,reviewed_at=now(),reviewed_by=(select auth.uid()) where id=v_request.id;
end;
$$;

create or replace function public.admin_bot_list_connections()
returns table(user_id uuid,full_name text,email text,telegram_user_id bigint,telegram_username text,status text,linked_at timestamptz,permissions text[])
language plpgsql stable security definer set search_path = ''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can view Bot connections.' using errcode='42501'; end if;
 return query select l.user_id,concat_ws(' ',p.first_name,p.last_name)::text,u.email::text,l.telegram_user_id,l.telegram_username,l.status,l.linked_at,
 coalesce(array(select ap.permission_key from public.admin_permissions ap where ap.user_id=l.user_id order by ap.permission_key),array[]::text[])
 from public.admin_bot_telegram_links l join auth.users u on u.id=l.user_id left join public.profiles p on p.id=l.user_id order by l.linked_at desc;
end;
$$;

create or replace function public.admin_bot_revoke_connection(p_user_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can revoke Bot connections.' using errcode='42501'; end if;
 update public.admin_bot_telegram_links set status='revoked',revoked_at=now() where user_id=p_user_id and status='active';
 if not found then raise exception 'Active Bot connection not found.'; end if;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values((select auth.uid()),p_user_id,'admin_bot_connection_revoked','{}'::jsonb);
end;
$$;

create or replace function public.admin_bot_check_access(p_telegram_user_id bigint)
returns jsonb language sql stable security definer set search_path = ''
as $$
 select case when l.user_id is null then jsonb_build_object('active',false)
 else jsonb_build_object('active',true,'user_id',l.user_id,'telegram_username',l.telegram_username,
  'permissions',coalesce((select jsonb_agg(ap.permission_key order by ap.permission_key) from public.admin_permissions ap where ap.user_id=l.user_id),'[]'::jsonb)) end
 from (select 1) seed
 left join public.admin_bot_telegram_links l on l.telegram_user_id=p_telegram_user_id and l.status='active'
 left join public.admin_accounts aa on aa.user_id=l.user_id and aa.status='active'
 where l.user_id is null or aa.user_id is not null;
$$;

revoke all on function public.admin_bot_generate_code(uuid) from public,anon;
revoke all on function public.admin_bot_submit_connection(text,bigint,text,text,text) from public,anon,authenticated;
revoke all on function public.admin_bot_list_requests() from public,anon;
revoke all on function public.admin_bot_review_request(uuid,text,text[]) from public,anon;
revoke all on function public.admin_bot_list_connections() from public,anon;
revoke all on function public.admin_bot_revoke_connection(uuid) from public,anon;
revoke all on function public.admin_bot_check_access(bigint) from public,anon,authenticated;
grant execute on function public.admin_bot_generate_code(uuid) to authenticated,service_role;
grant execute on function public.admin_bot_submit_connection(text,bigint,text,text,text) to service_role;
grant execute on function public.admin_bot_list_requests() to authenticated,service_role;
grant execute on function public.admin_bot_review_request(uuid,text,text[]) to authenticated,service_role;
grant execute on function public.admin_bot_list_connections() to authenticated,service_role;
grant execute on function public.admin_bot_revoke_connection(uuid) to authenticated,service_role;
grant execute on function public.admin_bot_check_access(bigint) to service_role;
