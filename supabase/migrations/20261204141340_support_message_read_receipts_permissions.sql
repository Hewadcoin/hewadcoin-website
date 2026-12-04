-- Restrict support message UPDATE to read_at only and authorize read receipts both ways.
-- Members can mark admin replies as read; authorized support admins can mark member messages as read.

revoke update on table public.support_messages from authenticated;
grant update (read_at) on public.support_messages to authenticated;

drop policy if exists support_messages_member_mark_read on public.support_messages;
drop policy if exists support_messages_update_admin on public.support_messages;
drop policy if exists support_messages_admin_mark_member_read on public.support_messages;

create policy support_messages_update_read_receipts
on public.support_messages
for update
to authenticated
using (
  (
    sender_role = 'admin'
    and exists (
      select 1
      from public.support_tickets t
      where t.id = support_messages.ticket_id
        and t.user_id = (select auth.uid())
    )
  )
  or
  (
    sender_role = 'member'
    and (select public.admin_mgmt_has_permission('user_management'))
  )
)
with check (
  (
    sender_role = 'admin'
    and exists (
      select 1
      from public.support_tickets t
      where t.id = support_messages.ticket_id
        and t.user_id = (select auth.uid())
    )
  )
  or
  (
    sender_role = 'member'
    and (select public.admin_mgmt_has_permission('user_management'))
  )
);

drop policy if exists support_messages_select_owner_admin on public.support_messages;
create policy support_messages_select_owner_admin
on public.support_messages
for select
to authenticated
using (
  exists (
    select 1
    from public.support_tickets t
    where t.id = support_messages.ticket_id
      and (
        t.user_id = (select auth.uid())
        or (select public.admin_mgmt_has_permission('user_management'))
      )
  )
);
