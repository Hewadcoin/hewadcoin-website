begin;

alter table public.admin_permissions
 drop constraint if exists admin_permissions_permission_key_check;
alter table public.admin_permissions
 add constraint admin_permissions_permission_key_check
 check(permission_key in (
  'dashboard','all_users','user_management','balance_management','deposit_management',
  'withdraw_management','send_hdc','staking_management','position_management','mining_management',
  'gift_management','referral_management','kyc_management','transaction_history','admin_list','settings',
  'admin_notifications','security_logs'
 ));

create or replace function public.admin_mgmt_add_admin(p_user_id uuid,p_permissions text[])
returns void language plpgsql security definer set search_path=''
as $$
declare v_key text;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can add administrators.' using errcode='42501'; end if;
 if p_user_id is null or p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then raise exception 'The Owner account cannot be added as a staff administrator.'; end if;
 if not exists(select 1 from auth.users where id=p_user_id) then raise exception 'User not found.'; end if;
 insert into public.admin_accounts(user_id,status,created_by,updated_at,suspended_at,deleted_at,deleted_by)
 values(p_user_id,'active',(select auth.uid()),now(),null,null,null)
 on conflict(user_id) do update set status='active',updated_at=now(),suspended_at=null,deleted_at=null,deleted_by=null;
 insert into public.user_roles(user_id,role) values(p_user_id,'admin') on conflict(user_id,role) do nothing;
 delete from public.admin_permissions where user_id=p_user_id;
 foreach v_key in array coalesce(p_permissions,array[]::text[]) loop
  if v_key not in('dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management','send_hdc','staking_management','position_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings','admin_notifications','security_logs') then raise exception 'Invalid or protected permission: %',v_key; end if;
  insert into public.admin_permissions(user_id,permission_key,granted_by) values(p_user_id,v_key,(select auth.uid()));
 end loop;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 values((select auth.uid()),p_user_id,'admin_added',jsonb_build_object('permissions',coalesce(p_permissions,array[]::text[])));
end;
$$;

create or replace function public.admin_mgmt_update_permissions(p_user_id uuid,p_permissions text[])
returns void language plpgsql security definer set search_path=''
as $$
declare v_key text;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can change administrator permissions.' using errcode='42501'; end if;
 if p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then raise exception 'Owner permissions cannot be changed.'; end if;
 if not exists(select 1 from public.admin_accounts where user_id=p_user_id and status in('active','suspended')) then raise exception 'Staff administrator not found.'; end if;
 foreach v_key in array coalesce(p_permissions,array[]::text[]) loop
  if v_key not in('dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management','send_hdc','staking_management','position_management','mining_management','gift_management','referral_management','kyc_management','transaction_history','admin_list','settings','admin_notifications','security_logs') then raise exception 'Invalid or protected permission: %',v_key; end if;
 end loop;
 delete from public.admin_permissions where user_id=p_user_id;
 insert into public.admin_permissions(user_id,permission_key,granted_by)
 select p_user_id,x,(select auth.uid()) from unnest(coalesce(p_permissions,array[]::text[])) x;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 values((select auth.uid()),p_user_id,'permissions_updated',jsonb_build_object('permissions',coalesce(p_permissions,array[]::text[])));
end;
$$;

create or replace function public.admin_mgmt_my_permissions()
returns text[] language sql stable security definer set search_path=''
as $$
 select case when public.is_hewad_owner() then array[
  'dashboard','all_users','user_management','balance_management','deposit_management','withdraw_management',
  'send_hdc','staking_management','position_management','mining_management','gift_management',
  'referral_management','kyc_management','transaction_history','admin_list','settings',
  'admin_notifications','security_logs'
 ]::text[] else coalesce((
  select array_agg(ap.permission_key order by ap.permission_key)
  from public.admin_accounts aa join public.admin_permissions ap on ap.user_id=aa.user_id
  where aa.user_id=(select auth.uid()) and aa.status='active'
 ),array[]::text[]) end;
$$;

create or replace function public.admin_activity_list(
  p_search text default null,
  p_admin_user_id uuid default null,
  p_operation text default null,
  p_status text default null,
  p_limit integer default 100,
  p_offset integer default 0
)
returns table (
  id bigint,
  actor_user_id uuid,
  actor_name text,
  actor_email text,
  actor_role text,
  actor_country text,
  section text,
  subsection text,
  operation text,
  summary text,
  target_user_id uuid,
  target_name text,
  target_email text,
  amount numeric,
  asset text,
  before_value jsonb,
  after_value jsonb,
  status text,
  result text,
  details jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare v_q text := nullif(trim(coalesce(p_search,'')),'');
begin
  if auth.uid() is null or not (
    public.is_hewad_owner()
    or exists(
      select 1
      from public.admin_accounts aa
      join public.admin_permissions ap on ap.user_id=aa.user_id
      where aa.user_id=(select auth.uid())
        and aa.status='active'
        and ap.permission_key in('admin_notifications','security_logs')
    )
  ) then
    raise exception 'Admin Notifications or Security Logs permission required.' using errcode='42501';
  end if;

  return query
  select l.id,l.actor_user_id,l.actor_name,l.actor_email,l.actor_role,l.actor_country,
         l.section,l.subsection,l.operation,l.summary,l.target_user_id,l.target_name,l.target_email,
         l.amount,l.asset,l.before_value,l.after_value,l.status,l.result,l.details,l.created_at
  from public.admin_activity_logs l
  where l.archived_at is null
    and (p_admin_user_id is null or l.actor_user_id=p_admin_user_id)
    and (p_operation is null or l.operation ilike '%'||p_operation||'%')
    and (p_status is null or l.status=p_status)
    and (v_q is null or concat_ws(' ',l.actor_name,l.actor_email,l.target_name,l.target_email,
          l.operation,l.section,l.subsection,l.summary,l.actor_user_id::text,l.target_user_id::text)
          ilike '%'||v_q||'%')
  order by l.created_at desc,l.id desc
  limit greatest(1,least(coalesce(p_limit,100),200))
  offset greatest(coalesce(p_offset,0),0);
end;
$function$;

revoke all on function public.admin_activity_list(text,uuid,text,text,integer,integer) from public,anon;
grant execute on function public.admin_activity_list(text,uuid,text,text,integer,integer) to authenticated;

commit;
