-- Public HEWAD COIN Telegram bot analytics and private-bot admin management.
-- No message text or sensitive message payloads are stored.

create table if not exists public.hewad_public_bot_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_key text not null default 'other',
  created_at timestamptz not null default now()
);
create index if not exists hewad_public_bot_usage_created_idx on public.hewad_public_bot_usage(created_at desc);
create index if not exists hewad_public_bot_usage_user_created_idx on public.hewad_public_bot_usage(user_id,created_at desc);
alter table public.hewad_public_bot_usage enable row level security;
revoke all on public.hewad_public_bot_usage from public, anon, authenticated;
grant insert on public.hewad_public_bot_usage to service_role;
grant usage, select on sequence public.hewad_public_bot_usage_id_seq to service_role;

create or replace function public.hewad_public_bot_admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_total_linked bigint;
  v_month_linked bigint;
  v_today_linked bigint;
  v_first_linked_at timestamptz;
begin
  if not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can view public Bot statistics.' using errcode='42501';
  end if;

  select count(*), min(linked_at)
    into v_total_linked, v_first_linked_at
    from public.telegram_account_links;

  select count(*) into v_month_linked
    from public.telegram_account_links
    where linked_at >= (date_trunc('month', now() at time zone 'Asia/Kabul') at time zone 'Asia/Kabul');

  select count(*) into v_today_linked
    from public.telegram_account_links
    where linked_at >= (date_trunc('day', now() at time zone 'Asia/Kabul') at time zone 'Asia/Kabul');

  return jsonb_build_object(
    'total_linked_users', v_total_linked,
    'new_users_this_month', v_month_linked,
    'new_users_today', v_today_linked,
    'first_linked_at', v_first_linked_at
  );
end;
$$;
revoke all on function public.hewad_public_bot_admin_stats() from public, anon;
grant execute on function public.hewad_public_bot_admin_stats() to authenticated;

create or replace function public.hewad_bot_list_rejected_requests(p_bot_key text)
returns table(request_id uuid,user_id uuid,full_name text,email text,telegram_user_id bigint,telegram_username text,created_at timestamptz,reviewed_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
  if not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can view rejected Bot requests.' using errcode='42501';
  end if;
  if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
  return query
    select r.id,r.user_id,concat_ws(' ',p.first_name,p.last_name)::text,u.email::text,
           r.telegram_user_id,r.telegram_username,r.created_at,r.reviewed_at
    from public.hewad_bot_connection_requests r
    join auth.users u on u.id=r.user_id
    left join public.profiles p on p.id=r.user_id
    where r.bot_key=p_bot_key and r.status='rejected'
    order by r.reviewed_at desc nulls last,r.created_at desc;
end;
$$;

create or replace function public.hewad_bot_delete_rejected_request(p_request_id uuid,p_bot_key text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_user_id uuid;
begin
  if not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can delete rejected Bot requests.' using errcode='42501';
  end if;
  if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
  delete from public.hewad_bot_connection_requests
   where id=p_request_id and bot_key=p_bot_key and status='rejected'
   returning user_id into v_user_id;
  if not found then raise exception 'Rejected request not found.'; end if;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(auth.uid(),v_user_id,'hewad_bot_rejected_request_deleted',jsonb_build_object('request_id',p_request_id,'bot_key',p_bot_key));
end;
$$;

create or replace function public.hewad_bot_update_permissions(p_user_id uuid,p_bot_key text,p_permissions text[])
returns void language plpgsql security definer set search_path=''
as $$
declare v_key text; v_owner_id constant uuid:='2d92f1b7-5134-4026-837f-fb3056923a04';
declare v_permissions text[]:=coalesce(p_permissions,array[]::text[]);
begin
  if not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can change Bot permissions.' using errcode='42501';
  end if;
  if p_bot_key not in('control','ai') then raise exception 'Invalid bot.'; end if;
  if p_user_id is null or p_user_id=v_owner_id then
    raise exception 'The Super Admin permissions are protected.' using errcode='42501';
  end if;
  if not exists(select 1 from public.hewad_bot_telegram_links where bot_key=p_bot_key and user_id=p_user_id and status='active') then
    raise exception 'Active Bot connection not found.' using errcode='P0002';
  end if;
  foreach v_key in array v_permissions loop
    if v_key not in('dashboard','all_users','user_management','deposit_management','withdraw_management','staking_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings') then
      raise exception 'Invalid Bot permission: %',v_key;
    end if;
  end loop;
  delete from public.hewad_bot_permissions where bot_key=p_bot_key and user_id=p_user_id;
  insert into public.hewad_bot_permissions(bot_key,user_id,permission_key,granted_by)
    select p_bot_key,p_user_id,x,auth.uid() from unnest(v_permissions) x;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
    values(auth.uid(),p_user_id,'hewad_bot_permissions_updated',jsonb_build_object('bot_key',p_bot_key,'permissions',v_permissions));
end;
$$;

revoke all on function public.hewad_bot_list_rejected_requests(text) from public,anon;
revoke all on function public.hewad_bot_delete_rejected_request(uuid,text) from public,anon;
revoke all on function public.hewad_bot_update_permissions(uuid,text,text[]) from public,anon;
grant execute on function public.hewad_bot_list_rejected_requests(text) to authenticated,service_role;
grant execute on function public.hewad_bot_delete_rejected_request(uuid,text) to authenticated,service_role;
grant execute on function public.hewad_bot_update_permissions(uuid,text,text[]) to authenticated,service_role;
