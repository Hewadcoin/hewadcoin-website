create or replace function public.hwc_um_admin_set_user_status(
  p_user_id uuid,p_action text,p_reason text default null
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('user_management') then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  if exists(select 1 from public.admin_accounts aa
    where aa.user_id=p_user_id and aa.status in ('active','suspended')) then
    raise exception 'Staff administrator accounts must be managed from Admin Management.';
  end if;
  return public.hwc_um_set_user_status(p_user_id,p_action,p_reason);
end;
$function$;

create or replace function public.hwc_um_soft_delete_user(
  p_user_id uuid,p_reason text
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  actor uuid := auth.uid();
  previous_status text;
  why text := nullif(left(btrim(coalesce(p_reason,'')),1000),'');
  email_value text;
begin
  if actor is null or not public.admin_mgmt_has_permission('user_management') then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  if p_user_id is null or p_user_id=actor
     or p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then
    raise exception 'This protected account cannot be deleted.';
  end if;
  if exists(select 1 from public.admin_accounts aa
    where aa.user_id=p_user_id and aa.status in ('active','suspended')) then
    raise exception 'Staff administrator accounts must be managed from Admin Management.';
  end if;
  if why is null then raise exception 'A deletion reason is required.'; end if;

  select p.account_status,u.email into previous_status,email_value
  from public.profiles p join auth.users u on u.id=p.id
  where p.id=p_user_id for update of p;
  if not found then raise exception 'User not found.'; end if;
  if previous_status='suspended' then
    raise exception 'Unblock the account before marking it as deleted.';
  end if;
  if exists(select 1 from public.hwc_user_admin_deletions d
    where d.user_id=p_user_id and d.restored_at is null) then
    raise exception 'This account is already in Delete User.';
  end if;

  insert into public.hwc_user_admin_deletions(user_id,deleted_by,previous_account_status,reason)
  values(p_user_id,actor,previous_status,why);

  update public.profiles set account_status='suspended',updated_at=now()
  where id=p_user_id;
  update auth.users set banned_until='infinity'::timestamptz where id=p_user_id;
  delete from auth.sessions where user_id=p_user_id;

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(actor,p_user_id,'user_soft_deleted',jsonb_build_object(
    'reason',why,'previous_status',previous_status,'email',email_value));
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,'Account temporarily deleted',
    'Your account has been temporarily deactivated by an administrator. Contact support for assistance.',
    'account_status');
  return jsonb_build_object('status','deleted');
end;
$function$;