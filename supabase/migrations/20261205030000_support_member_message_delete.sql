-- Allow members to delete only their own Website Support messages and attachments.
-- Admin-only conversation deletion remains unchanged.
drop policy if exists support_messages_delete_member_own on public.support_messages;
create policy support_messages_delete_member_own
on public.support_messages
for delete
to authenticated
using (
  sender_role = 'member'
  and sender_id = (select auth.uid())
  and exists (
    select 1 from public.support_tickets t
    where t.id = support_messages.ticket_id
      and t.user_id = (select auth.uid())
  )
);

drop policy if exists support_media_delete_owner on storage.objects;
create policy support_media_delete_owner
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'support-attachments'
  and exists (
    select 1 from public.support_tickets t
    where t.id::text = (storage.foldername(name))[1]
      and t.user_id = (select auth.uid())
  )
);
