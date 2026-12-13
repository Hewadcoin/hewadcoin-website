-- Allow each chat participant to edit only their own support message text.
-- Preserve the existing read-receipt restrictions and attachment metadata protections.
revoke update on table public.support_messages from authenticated;
grant update (read_at, message, edited_at) on table public.support_messages to authenticated;

drop policy if exists support_messages_edit_own_member on public.support_messages;
create policy support_messages_edit_own_member
on public.support_messages
for update
to authenticated
using (
  sender_role = 'member'
  and sender_id = (select auth.uid())
  and exists (
    select 1 from public.support_tickets t
    where t.id = support_messages.ticket_id
      and t.user_id = (select auth.uid())
      and t.status <> 'closed'
  )
)
with check (
  sender_role = 'member'
  and sender_id = (select auth.uid())
  and exists (
    select 1 from public.support_tickets t
    where t.id = support_messages.ticket_id
      and t.user_id = (select auth.uid())
  )
);

drop policy if exists support_messages_edit_own_admin on public.support_messages;
create policy support_messages_edit_own_admin
on public.support_messages
for update
to authenticated
using (
  sender_role = 'admin'
  and sender_id = (select auth.uid())
  and public.admin_mgmt_has_permission('user_management')
)
with check (
  sender_role = 'admin'
  and sender_id = (select auth.uid())
  and public.admin_mgmt_has_permission('user_management')
);

create or replace function public.hwc_guard_support_message_read_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  is_own_edit boolean := false;
begin
  is_own_edit :=
    new.sender_id = (select auth.uid())
    and old.sender_id = (select auth.uid())
    and (
      (old.sender_role = 'member' and exists (
        select 1 from public.support_tickets t
        where t.id = old.ticket_id and t.user_id = (select auth.uid())
      ))
      or
      (old.sender_role = 'admin' and public.admin_mgmt_has_permission('user_management'))
    );

  if is_own_edit and (
    new.message is distinct from old.message
    or new.edited_at is distinct from old.edited_at
  ) then
    if new.id is distinct from old.id
      or new.ticket_id is distinct from old.ticket_id
      or new.sender_id is distinct from old.sender_id
      or new.sender_role is distinct from old.sender_role
      or new.created_at is distinct from old.created_at
      or new.deleted_at is distinct from old.deleted_at
      or new.read_at is distinct from old.read_at
      or new.attachment_path is distinct from old.attachment_path
      or new.attachment_mime_type is distinct from old.attachment_mime_type
      or new.attachment_name is distinct from old.attachment_name
      or new.attachment_size_bytes is distinct from old.attachment_size_bytes
    then
      raise exception 'Support message edits may only change message text and edited_at';
    end if;
    if char_length(trim(new.message)) < 1 or char_length(new.message) > 5000 then
      raise exception 'Support message must contain 1 to 5000 characters';
    end if;
    new.edited_at := coalesce(new.edited_at, now());
    return new;
  end if;

  -- Admins may mark member messages as read; members may mark admin replies as read.
  if public.admin_mgmt_has_permission('user_management') then
    if old.sender_role <> 'member'
      or new.id is distinct from old.id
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
    then
      raise exception 'Support admins may only mark member messages as read';
    end if;
  else
    if old.sender_role <> 'admin'
      or not exists (
        select 1 from public.support_tickets t
        where t.id = old.ticket_id and t.user_id = (select auth.uid())
      )
      or new.id is distinct from old.id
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
    then
      raise exception 'Members may only mark support replies as read';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.hwc_guard_support_message_read_update() from public, anon, authenticated;
