
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hwc-chat','hwc-chat',false,15728640,
  array['image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav','audio/aac']
)
on conflict (id) do update set
  public=false,
  file_size_limit=15728640,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "hwc_chat_storage_select" on storage.objects;
create policy "hwc_chat_storage_select" on storage.objects
for select to authenticated
using (
  bucket_id='hwc-chat'
  and (
    public.hwc_chat_admin()
    or (storage.foldername(name))[1]=(select auth.uid())::text
  )
);

drop policy if exists "hwc_chat_storage_insert" on storage.objects;
create policy "hwc_chat_storage_insert" on storage.objects
for insert to authenticated
with check (
  bucket_id='hwc-chat'
  and (
    public.hwc_chat_admin()
    or (storage.foldername(name))[1]=(select auth.uid())::text
  )
);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='hwc_chat'
  ) then
    alter publication supabase_realtime add table public.hwc_chat;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='hwc_chat_msg'
  ) then
    alter publication supabase_realtime add table public.hwc_chat_msg;
  end if;
end $$;
