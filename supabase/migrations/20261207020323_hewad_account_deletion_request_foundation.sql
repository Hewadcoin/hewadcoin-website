-- HEWAD COIN: account deletion request foundation.
-- Adds request tracking only; does not delete or modify existing user accounts.
create table if not exists private.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  request_reference text not null unique default ('HWD-DEL-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
  user_id uuid,
  email text,
  full_name text,
  card_number text,
  referral_code text,
  requested_at timestamptz not null default now(),
  execute_after timestamptz not null default (now() + interval '24 hours'),
  status text not null default 'requested' check (status in ('requested','deleting','deleted')),
  deleted_at timestamptz,
  last_error text,
  constraint account_deletion_requests_dates_check check (execute_after >= requested_at)
);
create unique index if not exists account_deletion_one_open_request_per_user
  on private.account_deletion_requests(user_id)
  where user_id is not null and status in ('requested','deleting');
create index if not exists account_deletion_requests_due_idx
  on private.account_deletion_requests(execute_after)
  where status in ('requested','deleting');
create table if not exists private.account_deletion_financial_archive (
  id bigint generated always as identity primary key,
  deletion_request_id uuid not null references private.account_deletion_requests(id) on delete cascade,
  source_table text not null,
  source_record_id text not null,
  occurred_at timestamptz,
  asset text,
  amount numeric,
  record_status text,
  record_type text,
  sanitized_record jsonb not null default '{}'::jsonb,
  archived_at timestamptz not null default now(),
  unique(deletion_request_id, source_table, source_record_id)
);
alter table private.account_deletion_requests enable row level security;
alter table private.account_deletion_financial_archive enable row level security;
revoke all on private.account_deletion_requests from public, anon, authenticated;
revoke all on private.account_deletion_financial_archive from public, anon, authenticated;

create or replace function public.hwc_account_deletion_create_request(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare u auth.users%rowtype; p public.profiles%rowtype; existing private.account_deletion_requests%rowtype; created private.account_deletion_requests%rowtype;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'Service authorization required.' using errcode='42501'; end if;
  if p_user_id is null then raise exception 'User ID is required.'; end if;
  select * into u from auth.users where id=p_user_id;
  if not found then raise exception 'Account not found.'; end if;
  if u.email_confirmed_at is null or nullif(btrim(u.email),'') is null then raise exception 'A verified email address is required.'; end if;
  if exists(select 1 from public.admin_accounts aa where aa.user_id=p_user_id)
     or exists(select 1 from public.user_roles ur where ur.user_id=p_user_id and ur.role='admin') then
    raise exception 'Administrator accounts cannot request self-deletion.';
  end if;
  select * into existing from private.account_deletion_requests
   where user_id=p_user_id and status in ('requested','deleting') order by requested_at desc limit 1;
  if found then return jsonb_build_object('id',existing.id,'request_reference',existing.request_reference,'status',existing.status,'requested_at',existing.requested_at,'execute_after',existing.execute_after); end if;
  select * into p from public.profiles where id=p_user_id;
  insert into private.account_deletion_requests(user_id,email,full_name,card_number,referral_code)
  values(p_user_id,lower(u.email),nullif(btrim(concat_ws(' ',p.first_name,p.last_name)),''),p.card_number,p.referral_code)
  returning * into created;
  return jsonb_build_object('id',created.id,'request_reference',created.request_reference,'status',created.status,'requested_at',created.requested_at,'execute_after',created.execute_after);
end;
$function$;

create or replace function public.hwc_account_deletion_get_status()
returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare uid uuid := auth.uid(); r private.account_deletion_requests%rowtype;
begin
  if uid is null then raise exception 'Authentication required.' using errcode='42501'; end if;
  select * into r from private.account_deletion_requests where user_id=uid and status in ('requested','deleting') order by requested_at desc limit 1;
  if not found then return jsonb_build_object('status','none'); end if;
  return jsonb_build_object('request_reference',r.request_reference,'status',r.status,'requested_at',r.requested_at,'execute_after',r.execute_after);
end;
$function$;

create or replace function public.hwc_admin_account_deletion_list(p_status text default 'requested',p_search_type text default 'name',p_search_value text default '')
returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare st text:=lower(coalesce(p_status,'requested')); typ text:=lower(coalesce(p_search_type,'name')); term text:=nullif(btrim(coalesce(p_search_value,'')),''); result jsonb;
begin
  if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
  if st not in ('requested','deleted') then raise exception 'Invalid deletion list.'; end if;
  if typ not in ('name','email','referral','card') then raise exception 'Invalid search type.'; end if;
  if st='requested' then
    select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'request_reference',r.request_reference,'status',r.status,'email',r.email,'full_name',r.full_name,'card_number',r.card_number,'referral_code',r.referral_code,'requested_at',r.requested_at,'execute_after',r.execute_after) order by r.requested_at desc),'[]'::jsonb)
    into result from private.account_deletion_requests r where r.status in ('requested','deleting')
      and (term is null or (typ='name' and coalesce(r.full_name,'') ilike '%'||term||'%') or (typ='email' and coalesce(r.email,'') ilike '%'||term||'%') or (typ='referral' and coalesce(r.referral_code,'') ilike '%'||term||'%') or (typ='card' and coalesce(r.card_number,'') ilike '%'||term||'%'));
  else
    select coalesce(jsonb_agg(jsonb_build_object('request_reference',r.request_reference,'deleted_at',r.deleted_at) order by r.deleted_at desc),'[]'::jsonb)
    into result from private.account_deletion_requests r where r.status='deleted';
  end if;
  return jsonb_build_object('records',coalesce(result,'[]'::jsonb));
end;
$function$;

revoke all on function public.hwc_account_deletion_create_request(uuid) from public,anon,authenticated;
grant execute on function public.hwc_account_deletion_create_request(uuid) to service_role;
revoke all on function public.hwc_account_deletion_get_status() from public,anon;
grant execute on function public.hwc_account_deletion_get_status() to authenticated;
revoke all on function public.hwc_admin_account_deletion_list(text,text,text) from public,anon;
grant execute on function public.hwc_admin_account_deletion_list(text,text,text) to authenticated;
