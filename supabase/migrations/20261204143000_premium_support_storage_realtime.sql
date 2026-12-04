-- HEWAD COIN Premium Support: private image storage, admin read receipts and realtime.
-- Existing support tables and RLS policies are retained; this migration adds only missing capabilities.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('support-attachments', 'support-attachments', false, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='support_attachments_owner_or_admin_read') then
    create policy support_attachments_owner_or_admin_read on storage.objects
      for select to authenticated
      using (
        bucket_id = 'support-attachments'
        and (
          (storage.foldername(name))[1] = (select auth.uid())::text
          or (select public.admin_mgmt_has_permission('user_management'))
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='support_attachments_owner_or_admin_insert') then
    create policy support_attachments_owner_or_admin_insert on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'support-attachments'
        and (
          (storage.foldername(name))[1] = (select auth.uid())::text
          or (select public.admin_mgmt_has_permission('user_management'))
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='support_attachments_admin_delete') then
    create policy support_attachments_admin_delete on storage.objects
      for delete to authenticated
      using (
        bucket_id = 'support-attachments'
        and (select public.admin_mgmt_has_permission('user_management'))
      );
  end if;
end $$;

drop policy if exists support_attachments_owner_or_admin_insert on storage.objects;

create or replace function public.support_validate_attachment_path()
returns trigger
language plpgsql
set search_path = public
as $
begin
  if new.attachment_path is not null
     and split_part(new.attachment_path, '/', 1) <> new.sender_id::text then
    raise exception 'Support attachment path must belong to the message sender';
  end if;
  return new;
end;
$;
revoke all on function public.support_validate_attachment_path() from public, anon, authenticated;

drop trigger if exists support_validate_attachment_path on public.support_messages;
create trigger support_validate_attachment_path
before insert or update of attachment_path, sender_id
on public.support_messages
for each row execute function public.support_validate_attachment_path();

do $
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='support_messages' and policyname='support_messages_admin_mark_member_read') then
    create policy support_messages_admin_mark_member_read on public.support_messages
      for update to authenticated
      using (
        sender_role = 'member'
        and (select public.admin_mgmt_has_permission('user_management'))
      )
      with check (
        sender_role = 'member'
        and (select public.admin_mgmt_has_permission('user_management'))
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='support_messages'
  ) then
    alter publication supabase_realtime add table public.support_messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='support_tickets'
  ) then
    alter publication supabase_realtime add table public.support_tickets;
  end if;
end $$;
