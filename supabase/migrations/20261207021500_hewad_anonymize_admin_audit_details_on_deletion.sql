-- Remove potentially identifying JSON details from admin audit rows when a user is unlinked.
create or replace function private.hwc_anonymize_admin_audit_details_on_user_unlink()
returns trigger language plpgsql set search_path to ''
as $function$
begin
  if (old.actor_user_id is not null and new.actor_user_id is null)
     or (old.target_user_id is not null and new.target_user_id is null) then
    new.details := jsonb_build_object('anonymized',true);
  end if;
  return new;
end;
$function$;
drop trigger if exists hwc_anonymize_admin_audit_details_on_user_unlink on public.admin_audit_logs;
create trigger hwc_anonymize_admin_audit_details_on_user_unlink
before update of actor_user_id,target_user_id on public.admin_audit_logs
for each row execute function private.hwc_anonymize_admin_audit_details_on_user_unlink();
