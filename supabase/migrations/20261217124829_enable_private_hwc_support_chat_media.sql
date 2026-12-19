
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'hwc-chat','hwc-chat',false,15728640,
  array['image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/ogg','audio/mpeg','audio/mp4','audio/wav','audio/x-wav']
)
on conflict (id) do update
set public=false,
    file_size_limit=15728640,
    allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "hwc_chat_files_read" on storage.objects;
create policy "hwc_chat_files_read"
on storage.objects for select to authenticated
using (
  bucket_id='hwc-chat'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.hwc_chat_admin()
  )
);

drop policy if exists "hwc_chat_files_insert" on storage.objects;
create policy "hwc_chat_files_insert"
on storage.objects for insert to authenticated
with check (
  bucket_id='hwc-chat'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.hwc_chat_admin()
  )
);
