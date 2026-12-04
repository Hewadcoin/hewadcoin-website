-- HEWAD COIN Premium Support System (additive migration)
alter table public.support_tickets add column if not exists user_email text;
alter table public.support_messages
  add column if not exists attachment_path text,
  add column if not exists attachment_mime_type text,
  add column if not exists attachment_name text,
  add column if not exists attachment_size_bytes bigint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='support_messages_attachment_mime_check' and conrelid='public.support_messages'::regclass) then
    alter table public.support_messages add constraint support_messages_attachment_mime_check
      check (attachment_mime_type is null or attachment_mime_type in ('image/jpeg','image/png','image/webp'));
  end if;
  if not exists (select 1 from pg_constraint where conname='support_messages_attachment_size_check' and conrelid='public.support_messages'::regclass) then
    alter table public.support_messages add constraint support_messages_attachment_size_check
      check (attachment_size_bytes is null or (attachment_size_bytes > 0 and attachment_size_bytes <= 5242880));
  end if;
end $$;

create or replace function public.hwc_support_set_ticket_email()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.user_email := auth.jwt() ->> 'email';
  return new;
end;
$$;
revoke all on function public.hwc_support_set_ticket_email() from public, anon, authenticated;
drop trigger if exists hwc_support_set_ticket_email on public.support_tickets;
create trigger hwc_support_set_ticket_email before insert on public.support_tickets
for each row execute function public.hwc_support_set_ticket_email();

create table if not exists public.support_settings (
  id boolean primary key default true check (id = true),
  support_email text,
  telegram_contact_type text check (telegram_contact_type is null or telegram_contact_type in ('username','phone')),
  telegram_contact_value text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint support_settings_email_format check (support_email is null or support_email = '' or support_email ~* '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$'),
  constraint support_settings_telegram_pair check (
    (telegram_contact_type is null and (telegram_contact_value is null or telegram_contact_value = ''))
    or (telegram_contact_type is not null and telegram_contact_value is not null and length(trim(telegram_contact_value)) > 0)
  )
);
insert into public.support_settings(id) values(true) on conflict(id) do nothing;
alter table public.support_settings enable row level security;
grant select,insert,update on public.support_settings to authenticated;
drop policy if exists support_settings_read_authenticated on public.support_settings;
create policy support_settings_read_authenticated on public.support_settings for select to authenticated using(true);
drop policy if exists support_settings_admin_insert on public.support_settings;
create policy support_settings_admin_insert on public.support_settings for insert to authenticated with check(admin_mgmt_has_permission('user_management'));
drop policy if exists support_settings_admin_update on public.support_settings;
create policy support_settings_admin_update on public.support_settings for update to authenticated using(admin_mgmt_has_permission('user_management')) with check(admin_mgmt_has_permission('user_management'));

create table if not exists public.ai_support_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.ai_support_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_support_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check(role in ('user','assistant')),
  content text not null check(char_length(trim(content)) between 1 and 8000),
  created_at timestamptz not null default now()
);
create index if not exists ai_support_conversations_user_updated_idx on public.ai_support_conversations(user_id,updated_at desc);
create index if not exists ai_support_messages_conversation_created_idx on public.ai_support_messages(conversation_id,created_at);
alter table public.ai_support_conversations enable row level security;
alter table public.ai_support_messages enable row level security;
grant select,insert,update,delete on public.ai_support_conversations to authenticated;
grant select,insert,delete on public.ai_support_messages to authenticated;

drop policy if exists ai_support_conversations_owner_select on public.ai_support_conversations;
create policy ai_support_conversations_owner_select on public.ai_support_conversations for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists ai_support_conversations_owner_insert on public.ai_support_conversations;
create policy ai_support_conversations_owner_insert on public.ai_support_conversations for insert to authenticated with check(user_id=(select auth.uid()));
drop policy if exists ai_support_conversations_owner_update on public.ai_support_conversations;
create policy ai_support_conversations_owner_update on public.ai_support_conversations for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
drop policy if exists ai_support_conversations_owner_delete on public.ai_support_conversations;
create policy ai_support_conversations_owner_delete on public.ai_support_conversations for delete to authenticated using(user_id=(select auth.uid()));

drop policy if exists ai_support_messages_owner_select on public.ai_support_messages;
create policy ai_support_messages_owner_select on public.ai_support_messages for select to authenticated using(
  user_id=(select auth.uid()) and exists(select 1 from public.ai_support_conversations c where c.id=ai_support_messages.conversation_id and c.user_id=(select auth.uid()))
);
drop policy if exists ai_support_messages_owner_insert on public.ai_support_messages;
create policy ai_support_messages_owner_insert on public.ai_support_messages for insert to authenticated with check(
  user_id=(select auth.uid()) and exists(select 1 from public.ai_support_conversations c where c.id=ai_support_messages.conversation_id and c.user_id=(select auth.uid()))
);
drop policy if exists ai_support_messages_owner_delete on public.ai_support_messages;
create policy ai_support_messages_owner_delete on public.ai_support_messages for delete to authenticated using(
  user_id=(select auth.uid()) and exists(select 1 from public.ai_support_conversations c where c.id=ai_support_messages.conversation_id and c.user_id=(select auth.uid()))
);

drop policy if exists support_messages_insert_sender on public.support_messages;
create policy support_messages_insert_sender on public.support_messages for insert to authenticated with check(
  sender_id=(select auth.uid()) and (
    (sender_role='admin' and admin_mgmt_has_permission('user_management'))
    or (sender_role='member' and exists(
      select 1 from public.support_tickets t where t.id=support_messages.ticket_id
        and t.user_id=(select auth.uid()) and t.status<>'closed'
    ))
  )
);
drop policy if exists support_messages_delete_admin on public.support_messages;
create policy support_messages_delete_admin on public.support_messages for delete to authenticated using(admin_mgmt_has_permission('user_management'));
drop policy if exists support_tickets_delete_admin on public.support_tickets;
create policy support_tickets_delete_admin on public.support_tickets for delete to authenticated using(admin_mgmt_has_permission('user_management'));

create index if not exists support_tickets_user_updated_idx on public.support_tickets(user_id,updated_at desc);
create index if not exists support_messages_ticket_created_idx on public.support_messages(ticket_id,created_at);

drop policy if exists support_attachments_read_owner_admin on storage.objects;
create policy support_attachments_read_owner_admin on storage.objects for select to authenticated using(
  bucket_id='profile-photos' and (storage.foldername(name))[1]='support'
  and exists(select 1 from public.support_tickets t where t.id::text=(storage.foldername(name))[2]
    and (t.user_id=(select auth.uid()) or admin_mgmt_has_permission('user_management')))
);
drop policy if exists support_attachments_upload_owner_admin on storage.objects;
create policy support_attachments_upload_owner_admin on storage.objects for insert to authenticated with check(
  bucket_id='profile-photos' and (storage.foldername(name))[1]='support'
  and exists(select 1 from public.support_tickets t where t.id::text=(storage.foldername(name))[2]
    and ((t.user_id=(select auth.uid()) and t.status<>'closed') or admin_mgmt_has_permission('user_management')))
);
drop policy if exists support_attachments_delete_admin on storage.objects;
create policy support_attachments_delete_admin on storage.objects for delete to authenticated using(
  bucket_id='profile-photos' and (storage.foldername(name))[1]='support'
  and admin_mgmt_has_permission('user_management')
);

do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='support_tickets') then alter publication supabase_realtime add table public.support_tickets; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='support_messages') then alter publication supabase_realtime add table public.support_messages; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ai_support_conversations') then alter publication supabase_realtime add table public.ai_support_conversations; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ai_support_messages') then alter publication supabase_realtime add table public.ai_support_messages; end if;
  end if;
end $$;
