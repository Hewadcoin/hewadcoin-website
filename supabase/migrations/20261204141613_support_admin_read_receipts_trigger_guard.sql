-- Harden the existing read-receipt guard for member and support-admin updates.
-- The trigger is already installed on support_messages; replace its function body only.
create or replace function public.hwc_guard_support_message_read_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.admin_mgmt_has_permission('user_management') then
    if old.sender_role = 'member' and (
      new.id is distinct from old.id
      or new.ticket_id is distinct from old.ticket_id
      or new.sender_id is distinct from old.sender_id
      or new.sender_role is distinct from old.sender_role
      or new.message is distinct from old.message
      or new.created_at is distinct from old.created_at
      or new.edited_at is distinct from old.edited_at
      or new.deleted_at is distinct from old.deleted_at
      or new.attachment_path is distinct from old.attachment_path
      or new.attachment_mime_type is distinct from old.attachment_mime_type
      or new.attachment_name is distinct from old.attachment_name
      or new.attachment_size_bytes is distinct from old.attachment_size_bytes
    ) then
      raise exception 'Support admins may only mark member messages as read';
    end if;
  else
    if new.id is distinct from old.id
      or new.ticket_id is distinct from old.ticket_id
      or new.sender_id is distinct from old.sender_id
      or new.sender_role is distinct from old.sender_role
      or new.message is distinct from old.message
      or new.created_at is distinct from old.created_at
      or new.edited_at is distinct from old.edited_at
      or new.deleted_at is distinct from old.deleted_at
      or new.attachment_path is distinct from old.attachment_path
      or new.attachment_mime_type is distinct from old.attachment_mime_type
      or new.attachment_name is distinct from old.attachment_name
      or new.attachment_size_bytes is distinct from old.attachment_size_bytes then
      raise exception 'Members may only mark support messages as read';
    end if;
    if old.sender_role <> 'admin' then
      raise exception 'Members may only mark administrator messages as read';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.hwc_guard_support_message_read_update() from public, anon, authenticated;
