begin;
create table if not exists public.admin_bot_permissions (
 user_id uuid not null references auth.users(id) on delete cascade,
 permission_key text not null check(permission_key in
 ('dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management',
  'send_hdc','staking_management','position_management','mining_management','gift_management','referral_management',
  'kyc_management','transaction_history','admin_list','settings')),
 granted_by uuid not null references auth.users(id),
 granted_at timestamptz not null default now(),
 primary key(user_id,permission_key)
);
alter table public.admin_bot_permissions enable row level security;
revoke all on public.admin_bot_permissions from anon,authenticated;

create or replace function public.admin_bot_review_request(p_request_id uuid,p_decision text,p_permissions text[] default array[]::text[])
returns void language plpgsql security definer set search_path=''
as $$
declare v_request public.admin_bot_connection_requests%rowtype;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can approve or reject Bot connections.' using errcode='42501'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'Invalid review decision.'; end if;
 select * into v_request from public.admin_bot_connection_requests where id=p_request_id and status='pending' for update;
 if not found then raise exception 'Pending connection request not found.'; end if;
 if p_decision='approved' then
  insert into public.admin_bot_telegram_links(user_id,telegram_user_id,telegram_username,status,linked_at,revoked_at)
  values(v_request.user_id,v_request.telegram_user_id,v_request.telegram_username,'active',now(),null)
  on conflict(user_id) do update set telegram_user_id=excluded.telegram_user_id,telegram_username=excluded.telegram_username,status='active',linked_at=now(),revoked_at=null;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(auth.uid(),v_request.user_id,'admin_bot_connection_approved',jsonb_build_object('request_id',v_request.id,'telegram_user_id',v_request.telegram_user_id,'permissions_assigned_separately',true));
 else
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(auth.uid(),v_request.user_id,'admin_bot_connection_rejected',jsonb_build_object('request_id',v_request.id,'telegram_user_id',v_request.telegram_user_id));
 end if;
 update public.admin_bot_connection_requests set status=p_decision,reviewed_at=now(),reviewed_by=auth.uid() where id=v_request.id;
end;
$$;

create or replace function public.admin_bot_list_connections()
returns table(user_id uuid,full_name text,email text,telegram_user_id bigint,telegram_username text,status text,linked_at timestamptz,permissions text[])
language plpgsql stable security definer set search_path=''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can view Bot connections.' using errcode='42501'; end if;
 return query select l.user_id,concat_ws(' ',p.first_name,p.last_name)::text,u.email::text,l.telegram_user_id,l.telegram_username,l.status,l.linked_at,
 coalesce(array(select bp.permission_key from public.admin_bot_permissions bp where bp.user_id=l.user_id order by bp.permission_key),array[]::text[])
 from public.admin_bot_telegram_links l join auth.users u on u.id=l.user_id left join public.profiles p on p.id=l.user_id order by l.linked_at desc;
end;
$$;

create or replace function public.admin_bot_update_permissions(p_user_id uuid,p_permissions text[])
returns void language plpgsql security definer set search_path=''
as $$
declare v_key text;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can change Bot permissions.' using errcode='42501'; end if;
 if not exists(select 1 from public.admin_bot_telegram_links where user_id=p_user_id and status='active') then raise exception 'An active Bot connection is required before assigning permissions.'; end if;
 foreach v_key in array coalesce(p_permissions,array[]::text[]) loop
  if v_key not in ('dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management','send_hdc','staking_management','position_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings') then raise exception 'Invalid or protected Bot permission: %',v_key; end if;
 end loop;
 delete from public.admin_bot_permissions where user_id=p_user_id;
 insert into public.admin_bot_permissions(user_id,permission_key,granted_by) select p_user_id,x,auth.uid() from unnest(coalesce(p_permissions,array[]::text[])) x;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(auth.uid(),p_user_id,'admin_bot_permissions_updated',jsonb_build_object('permissions',coalesce(p_permissions,array[]::text[])));
end;
$$;

create or replace function public.admin_bot_revoke_connection(p_user_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can revoke Bot connections.' using errcode='42501'; end if;
 update public.admin_bot_telegram_links set status='revoked',revoked_at=now() where user_id=p_user_id and status='active';
 if not found then raise exception 'Active Bot connection not found.'; end if;
 delete from public.admin_bot_permissions where user_id=p_user_id;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(auth.uid(),p_user_id,'admin_bot_connection_revoked','{}'::jsonb);
end;
$$;

create or replace function public.admin_bot_check_access(p_telegram_user_id bigint)
returns jsonb language sql stable security definer set search_path=''
as $$
 select case when l.user_id is null then jsonb_build_object('active',false)
 else jsonb_build_object('active',true,'user_id',l.user_id,'telegram_username',l.telegram_username,
  'permissions',coalesce((select jsonb_agg(bp.permission_key order by bp.permission_key) from public.admin_bot_permissions bp where bp.user_id=l.user_id),'[]'::jsonb)) end
 from (select 1) seed left join public.admin_bot_telegram_links l on l.telegram_user_id=p_telegram_user_id and l.status='active';
$$;

revoke all on function public.admin_bot_review_request(uuid,text,text[]) from public,anon,authenticated;
revoke all on function public.admin_bot_list_connections() from public,anon,authenticated;
revoke all on function public.admin_bot_update_permissions(uuid,text[]) from public,anon,authenticated;
revoke all on function public.admin_bot_revoke_connection(uuid) from public,anon,authenticated;
revoke all on function public.admin_bot_check_access(bigint) from public,anon,authenticated;
grant execute on function public.admin_bot_review_request(uuid,text,text[]) to authenticated,service_role;
grant execute on function public.admin_bot_list_connections() to authenticated,service_role;
grant execute on function public.admin_bot_update_permissions(uuid,text[]) to authenticated,service_role;
grant execute on function public.admin_bot_revoke_connection(uuid) to authenticated,service_role;
grant execute on function public.admin_bot_check_access(bigint) to service_role;
commit;