-- Add an account-level restricted state. Restricted members can still sign in,
-- but member operations that require account_status='active' remain unavailable.
alter table public.profiles drop constraint if exists profiles_account_status_check;
alter table public.profiles add constraint profiles_account_status_check
 check (account_status = any (array['pending'::text,'active'::text,'suspended'::text,'restricted'::text]));

create or replace function public.admin_set_account_status(p_user_id uuid,p_status text)
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not public.admin_mgmt_has_permission('user_management') then
  raise exception 'Administrator access required.' using errcode='42501';
 end if;
 if p_status not in ('pending','active','suspended','restricted') then
  raise exception 'Invalid account status.';
 end if;
 update public.profiles set account_status=p_status,updated_at=now() where id=p_user_id;
 if not found then raise exception 'User not found.'; end if;
end;
$$;

create or replace function public.hwc_um_set_user_status(p_user_id uuid,p_action text,p_reason text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 a uuid:=(select auth.uid());
 act text:=lower(btrim(coalesce(p_action,'')));
 why text:=nullif(left(btrim(coalesce(p_reason,'')),1000),'');
 previous text;
 restore_status text;
 email_value text;
 active_control boolean;
begin
 if a is null or not public.hwc_um_authorized() then
  raise exception 'User Management permission required.' using errcode='42501';
 end if;
 if act not in ('block','unblock','restrict','unrestrict') then
  raise exception 'Invalid account action.';
 end if;
 if p_user_id=a or p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then
  raise exception 'This protected account cannot be modified.';
 end if;
 select p.account_status,u.email into previous,email_value
 from public.profiles p join auth.users u on u.id=p.id
 where p.id=p_user_id for update of p;
 if not found then raise exception 'User not found.'; end if;

 if act='block' then
  if why is null then raise exception 'A blocking reason is required.'; end if;
  if previous not in ('active','pending','restricted') then
   raise exception 'This account is already suspended or otherwise restricted.';
  end if;
  update public.profiles set account_status='suspended',updated_at=now() where id=p_user_id;
  update auth.users set banned_until='infinity'::timestamptz where id=p_user_id;
  delete from auth.sessions where user_id=p_user_id;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(a,p_user_id,'user_blocked',jsonb_build_object('reason',why,'previous_status',previous,'new_status','suspended','email',email_value));
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,'Account access suspended','Your account access has been suspended. Contact support for assistance.','account_status');
  return jsonb_build_object('status','suspended');
 end if;

 if act='unblock' then
  select exists(
   select 1 from public.admin_audit_logs b
   where b.target_user_id=p_user_id and b.action='user_blocked'
    and not exists(select 1 from public.admin_audit_logs u where u.target_user_id=p_user_id and u.action='user_unblocked' and u.created_at>b.created_at)
  ) into active_control;
  if not active_control then raise exception 'No active administrator block exists for this user.'; end if;
  select coalesce(b.details->>'previous_status','active') into restore_status
  from public.admin_audit_logs b
  where b.target_user_id=p_user_id and b.action='user_blocked'
   and not exists(select 1 from public.admin_audit_logs u where u.target_user_id=p_user_id and u.action='user_unblocked' and u.created_at>b.created_at)
  order by b.created_at desc limit 1;
  if restore_status not in ('active','pending','restricted') then restore_status:='active'; end if;
  update public.profiles set account_status=restore_status,updated_at=now() where id=p_user_id and account_status='suspended';
  update auth.users set banned_until=null where id=p_user_id;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(a,p_user_id,'user_unblocked',jsonb_build_object('reason',why,'previous_status',previous,'new_status',restore_status,'email',email_value));
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,'Account access restored','Your account access has been restored.','account_status');
  return jsonb_build_object('status',restore_status);
 end if;

 if act='restrict' then
  if why is null then raise exception 'A restriction reason is required.'; end if;
  if previous not in ('active','pending') then raise exception 'Only an active or pending account can be restricted.'; end if;
  update public.profiles set account_status='restricted',updated_at=now() where id=p_user_id;
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(a,p_user_id,'user_restricted',jsonb_build_object('reason',why,'previous_status',previous,'new_status','restricted','email',email_value));
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,'Account temporarily restricted','Some account features have been temporarily restricted. Contact support for assistance.','account_status');
  return jsonb_build_object('status','restricted');
 end if;

 select exists(
  select 1 from public.admin_audit_logs b
  where b.target_user_id=p_user_id and b.action='user_restricted'
   and not exists(select 1 from public.admin_audit_logs u where u.target_user_id=p_user_id and u.action='user_unrestricted' and u.created_at>b.created_at)
 ) into active_control;
 if not active_control or previous<>'restricted' then
  raise exception 'No active administrator restriction exists for this user.';
 end if;
 select coalesce(b.details->>'previous_status','active') into restore_status
 from public.admin_audit_logs b
 where b.target_user_id=p_user_id and b.action='user_restricted'
  and not exists(select 1 from public.admin_audit_logs u where u.target_user_id=p_user_id and u.action='user_unrestricted' and u.created_at>b.created_at)
 order by b.created_at desc limit 1;
 if restore_status not in ('active','pending') then restore_status:='active'; end if;
 update public.profiles set account_status=restore_status,updated_at=now() where id=p_user_id and account_status='restricted';
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 values(a,p_user_id,'user_unrestricted',jsonb_build_object('reason',why,'previous_status',previous,'new_status',restore_status,'email',email_value));
 insert into public.notifications(user_id,title,body,notification_type)
 values(p_user_id,'Account restriction removed','Your account restriction has been removed.','account_status');
 return jsonb_build_object('status',restore_status);
end;
$$;

revoke all on function public.admin_set_account_status(uuid,text),public.hwc_um_set_user_status(uuid,text,text) from public,anon;
grant execute on function public.admin_set_account_status(uuid,text),public.hwc_um_set_user_status(uuid,text,text) to authenticated;