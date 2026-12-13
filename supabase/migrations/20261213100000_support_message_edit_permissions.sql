-- Enable safe editing of each sender's own Website Support messages.
-- Read receipts remain available in both directions; message identity and attachments stay immutable.
revoke update on table public.support_messages from authenticated;
grant update (read_at, message, edited_at) on public.support_messages to authenticated;

drop policy if exists support_messages_update_read_receipts on public.support_messages;
create policy support_messages_update_read_receipts
on public.support_messages
for update
to authenticated
using (
  (
    sender_role = 'admin'
    and exists (
      select 1 from public.support_tickets t
      where t.id = support_messages.ticket_id
        and t.user_id = (select auth.uid())
    )
  )
  or (
    sender_role = 'member'
    and (select public.admin_mgmt_has_permission('user_management'))
  )
  or (
    sender_role = 'member'
    and sender_id = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = support_messages.ticket_id
        and t.user_id = (select auth.uid())
    )
  )
  or (
    sender_role = 'admin'
    and sender_id = (select auth.uid())
    and (select public.admin_mgmt_has_permission('user_management'))
  )
)
with check (
  (
    sender_role = 'admin'
    and exists (
      select 1 from public.support_tickets t
      where t.id = support_messages.ticket_id
        and t.user_id = (select auth.uid())
    )
  )
  or (
    sender_role = 'member'
    and (select public.admin_mgmt_has_permission('user_management'))
  )
  or (
    sender_role = 'member'
    and sender_id = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = support_messages.ticket_id
        and t.user_id = (select auth.uid())
    )
  )
  or (
    sender_role = 'admin'
    and sender_id = (select auth.uid())
    and (select public.admin_mgmt_has_permission('user_management'))
  )
);

create or replace function public.hwc_guard_support_message_read_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_admin boolean := public.admin_mgmt_has_permission('user_management');
begin
  if new.id is distinct from old.id
    or new.ticket_id is distinct from old.ticket_id
    or new.sender_id is distinct from old.sender_id
    or new.sender_role is distinct from old.sender_role
    or new.created_at is distinct from old.created_at
    or new.deleted_at is distinct from old.deleted_at
    or new.attachment_path is distinct from old.attachment_path
    or new.attachment_mime_type is distinct from old.attachment_mime_type
    or new.attachment_name is distinct from old.attachment_name
    or new.attachment_size_bytes is distinct from old.attachment_size_bytes then
    raise exception 'Support message identity and attachments cannot be changed';
  end if;

  if new.message is distinct from old.message then
    if old.deleted_at is not null then
      raise exception 'Deleted support messages cannot be edited';
    end if;
    if length(new.message) > 4000 then
      raise exception 'Support messages are limited to 4000 characters';
    end if;
    if old.sender_role = 'member' then
      if old.sender_id <> (select auth.uid()) or not exists (
        select 1 from public.support_tickets t
        where t.id = old.ticket_id and t.user_id = (select auth.uid())
      ) then
        raise exception 'Members may only edit their own support messages';
      end if;
    elsif old.sender_role = 'admin' then
      if old.sender_id <> (select auth.uid()) or not v_admin then
        raise exception 'Administrators may only edit their own support replies';
      end if;
    else
      raise exception 'Invalid support message sender';
    end if;
    new.edited_at := now();
  elsif new.edited_at is distinct from old.edited_at then
    raise exception 'The edit timestamp is managed by the database';
  elsif new.read_at is distinct from old.read_at then
    if v_admin and old.sender_role = 'member' then
      null;
    elsif not v_admin and old.sender_role = 'admin' and exists (
      select 1 from public.support_tickets t
      where t.id = old.ticket_id and t.user_id = (select auth.uid())
    ) then
      null;
    else
      raise exception 'Not authorized to update this support read receipt';
    end if;
  else
    raise exception 'No permitted support message field was changed';
  end if;

  return new;
end;
$$;
revoke all on function public.hwc_guard_support_message_read_update() from public, anon, authenticated;
