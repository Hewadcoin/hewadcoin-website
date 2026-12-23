
begin;
create or replace function public.hwc_admin_publish_system_announcement(p_title text,p_body text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('admin_notifications') then
    raise exception 'Admin Notifications permission required.' using errcode='42501';
  end if;
  if nullif(trim(p_title),'') is null or nullif(trim(p_body),'') is null then
    raise exception 'Announcement title and message are required.';
  end if;
  if length(p_title)>180 or length(p_body)>4000 then
    raise exception 'Announcement title or message is too long.';
  end if;
  insert into public.notifications(user_id,title,body,notification_type)
  values(null,trim(p_title),trim(p_body),'system_announcement')
  returning id into v_id;
  insert into public.admin_audit_logs(actor_user_id,action,details)
  values(auth.uid(),'telegram_system_announcement_published',
    jsonb_build_object('notification_id',v_id,'title',trim(p_title)));
  return v_id;
end;
$function$;
revoke all on function public.hwc_admin_publish_system_announcement(text,text) from public,anon;
grant execute on function public.hwc_admin_publish_system_announcement(text,text) to authenticated;
commit;
