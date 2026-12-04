insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('support-attachments','support-attachments',false,15728640,
  array['image/jpeg','image/png','image/webp','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav','audio/aac'])
on conflict (id) do update set public=false,file_size_limit=15728640,allowed_mime_types=excluded.allowed_mime_types;

create policy "support_media_upload_owner_or_admin"
on storage.objects for insert to authenticated
with check (
  bucket_id='support-attachments'
  and exists (
    select 1 from public.support_tickets t
    where t.id::text=(storage.foldername(name))[1]
      and ((t.user_id=(select auth.uid()) and t.status<>'closed')
        or public.admin_mgmt_has_permission('user_management'))
  )
);

create policy "support_media_read_owner_or_admin"
on storage.objects for select to authenticated
using (
  bucket_id='support-attachments'
  and exists (
    select 1 from public.support_tickets t
    where t.id::text=(storage.foldername(name))[1]
      and (t.user_id=(select auth.uid()) or public.admin_mgmt_has_permission('user_management'))
  )
);

create policy "support_media_delete_admin"
on storage.objects for delete to authenticated
using (bucket_id='support-attachments' and public.admin_mgmt_has_permission('user_management'));
