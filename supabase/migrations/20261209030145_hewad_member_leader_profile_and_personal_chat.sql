create table if not exists public.hwc_personal_conversations (
  id uuid primary key default gen_random_uuid(),
  conversation_type text not null check (conversation_type in ('admin','leader')),
  member_id uuid not null references auth.users(id) on delete cascade,
  leader_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hwc_personal_conversation_participant_check check (
    (conversation_type='admin' and leader_id is null) or
    (conversation_type='leader' and leader_id is not null and leader_id <> member_id)
  )
);
create unique index if not exists hwc_personal_admin_conversation_once
  on public.hwc_personal_conversations(member_id) where conversation_type='admin';
create unique index if not exists hwc_personal_leader_conversation_once
  on public.hwc_personal_conversations(member_id,leader_id) where conversation_type='leader';
create index if not exists hwc_personal_conversations_leader_updated
  on public.hwc_personal_conversations(leader_id,updated_at desc) where conversation_type='leader';

create table if not exists public.hwc_personal_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.hwc_personal_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  message text,
  attachment_path text,
  attachment_mime_type text,
  attachment_name text,
  attachment_size_bytes bigint,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint hwc_personal_message_content_check check (
    (nullif(btrim(coalesce(message,'')),'') is not null) or attachment_path is not null
  ),
  constraint hwc_personal_message_length_check check (message is null or char_length(message) <= 5000),
  constraint hwc_personal_message_attachment_type_check check (
    attachment_mime_type is null or attachment_mime_type in
      ('image/jpeg','image/png','image/webp','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav','audio/aac')
  ),
  constraint hwc_personal_message_attachment_size_check check (
    attachment_size_bytes is null or attachment_size_bytes between 1 and 15728640
  )
);
create index if not exists hwc_personal_messages_conversation_created
  on public.hwc_personal_messages(conversation_id,created_at,id);
create index if not exists hwc_personal_messages_unread
  on public.hwc_personal_messages(conversation_id,read_at) where read_at is null;

alter table public.hwc_personal_conversations enable row level security;
alter table public.hwc_personal_messages enable row level security;
revoke all on public.hwc_personal_conversations from anon, public;
revoke all on public.hwc_personal_messages from anon, public;
grant select, insert on public.hwc_personal_conversations to authenticated;
grant select, insert, update on public.hwc_personal_messages to authenticated;

create policy hwc_personal_conversation_select on public.hwc_personal_conversations
for select to authenticated using (
  member_id=(select auth.uid())
  or (conversation_type='leader' and leader_id=(select auth.uid()))
  or (conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
);
create policy hwc_personal_conversation_insert on public.hwc_personal_conversations
for insert to authenticated with check (
  member_id=(select auth.uid()) and (
    (conversation_type='admin' and leader_id is null)
    or (conversation_type='leader' and leader_id is not null and exists (
      select 1 from public.profiles p where p.id=(select auth.uid()) and p.referred_by=leader_id
    ))
  )
);
create policy hwc_personal_message_select on public.hwc_personal_messages
for select to authenticated using (
  exists (select 1 from public.hwc_personal_conversations c where c.id=conversation_id and (
    c.member_id=(select auth.uid())
    or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
    or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
  ))
);
create policy hwc_personal_message_insert on public.hwc_personal_messages
for insert to authenticated with check (
  sender_id=(select auth.uid()) and exists (
    select 1 from public.hwc_personal_conversations c where c.id=conversation_id and (
      c.member_id=(select auth.uid())
      or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
      or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
    )
  )
);
create policy hwc_personal_message_update_read on public.hwc_personal_messages
for update to authenticated using (
  sender_id<>(select auth.uid()) and exists (
    select 1 from public.hwc_personal_conversations c where c.id=conversation_id and (
      c.member_id=(select auth.uid())
      or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
      or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
    )
  )
) with check (
  sender_id<>(select auth.uid()) and exists (
    select 1 from public.hwc_personal_conversations c where c.id=conversation_id and (
      c.member_id=(select auth.uid())
      or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
      or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
    )
  )
);

create or replace function private.hwc_guard_personal_message_read_update()
returns trigger language plpgsql set search_path=''
as $$
begin
  if new.id is distinct from old.id
    or new.conversation_id is distinct from old.conversation_id
    or new.sender_id is distinct from old.sender_id
    or new.message is distinct from old.message
    or new.attachment_path is distinct from old.attachment_path
    or new.attachment_mime_type is distinct from old.attachment_mime_type
    or new.attachment_name is distinct from old.attachment_name
    or new.attachment_size_bytes is distinct from old.attachment_size_bytes
    or new.created_at is distinct from old.created_at then
    raise exception 'Personal chat messages are immutable; only read receipts may change.';
  end if;
  if old.sender_id=auth.uid() then raise exception 'You cannot mark your own message as read.'; end if;
  return new;
end;
$$;
revoke all on function private.hwc_guard_personal_message_read_update() from public, anon, authenticated;
create trigger hwc_personal_message_read_guard
before update on public.hwc_personal_messages
for each row execute function private.hwc_guard_personal_message_read_update();

create or replace function private.hwc_touch_personal_conversation()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  update public.hwc_personal_conversations set updated_at=now() where id=new.conversation_id;
  return new;
end;
$$;
revoke all on function private.hwc_touch_personal_conversation() from public, anon, authenticated;
create trigger hwc_personal_message_touch_conversation
after insert on public.hwc_personal_messages
for each row execute function private.hwc_touch_personal_conversation();

create or replace function private.hwc_member_leader_profile_core()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  v_uid uuid:=auth.uid();
  v_leader_id uuid;
  v_result jsonb;
begin
  if v_uid is null then raise exception 'Authentication required.' using errcode='42501'; end if;
  select p.referred_by into v_leader_id from public.profiles p where p.id=v_uid;
  if v_leader_id is null then return jsonb_build_object('has_leader',false); end if;
  select jsonb_build_object(
    'has_leader',true,'user_id',leader.id,'first_name',leader.first_name,
    'last_name',leader.last_name,'referral_code',leader.referral_code,
    'avatar_url',leader.avatar_url,'account_status',leader.account_status,
    'total_invited_members',(select count(*) from public.profiles child where child.referred_by=leader.id),
    'active_members',(
      select count(*) from public.profiles child
      where child.referred_by=leader.id and child.account_status='active'
        and exists (select 1 from public.staking_positions sp
          where sp.user_id=child.id and sp.asset='HDC' and sp.status='active'
            and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted)
    )
  ) into v_result from public.profiles leader where leader.id=v_leader_id;
  return coalesce(v_result,jsonb_build_object('has_leader',false));
end;
$$;
revoke all on function private.hwc_member_leader_profile_core() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.hwc_member_leader_profile_core() to authenticated;
create or replace function public.hwc_member_leader_profile()
returns jsonb language sql stable security invoker set search_path=''
as $$ select private.hwc_member_leader_profile_core(); $$;
revoke all on function public.hwc_member_leader_profile() from public, anon;
grant execute on function public.hwc_member_leader_profile() to authenticated;

create policy hwc_member_read_direct_leader_avatar on storage.objects
for select to authenticated using (
  bucket_id='profile-photos' and (storage.foldername(name))[1]=(
    select p.referred_by::text from public.profiles p where p.id=(select auth.uid())
  )
);
create policy hwc_personal_chat_attachment_read on storage.objects
for select to authenticated using (
  bucket_id='support-attachments' and (storage.foldername(name))[1]='personal-chat'
  and exists (select 1 from public.hwc_personal_conversations c
    where c.id::text=(storage.foldername(name))[2] and (
      c.member_id=(select auth.uid())
      or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
      or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
    ))
);
create policy hwc_personal_chat_attachment_upload on storage.objects
for insert to authenticated with check (
  bucket_id='support-attachments' and (storage.foldername(name))[1]='personal-chat'
  and (storage.foldername(name))[3]=(select auth.uid())::text
  and exists (select 1 from public.hwc_personal_conversations c
    where c.id::text=(storage.foldername(name))[2] and (
      c.member_id=(select auth.uid())
      or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
      or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
    ))
);
create policy hwc_personal_chat_attachment_delete on storage.objects
for delete to authenticated using (
  bucket_id='support-attachments' and (storage.foldername(name))[1]='personal-chat'
  and ((storage.foldername(name))[3]=(select auth.uid())::text or public.admin_mgmt_has_permission('user_management'))
  and exists (select 1 from public.hwc_personal_conversations c
    where c.id::text=(storage.foldername(name))[2] and (
      c.member_id=(select auth.uid())
      or (c.conversation_type='leader' and c.leader_id=(select auth.uid()))
      or (c.conversation_type='admin' and public.admin_mgmt_has_permission('user_management'))
    ))
);
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='hwc_personal_messages') then
    alter publication supabase_realtime add table public.hwc_personal_messages;
  end if;
end;
$$;