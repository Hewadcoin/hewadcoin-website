create table public.hwc_chat(user_id uuid primary key references auth.users on delete cascade,name text,last text,blocked boolean not null default false,updated_at timestamptz default now());
create table public.hwc_chat_msg(id bigint generated always as identity primary key,user_id uuid not null references auth.users on delete cascade,from_admin boolean not null,kind text not null check(kind in('text','image','voice')),body text not null check(length(body)<=4000),created_at timestamptz not null default now(),read_at timestamptz);
create index on public.hwc_chat_msg(user_id,id);
create function public.hwc_chat_admin() returns boolean language sql stable security definer set search_path='' as
$$select exists(select 1 from auth.users where id=auth.uid() and lower(email)='hewadcoin@gmail.com' and email_confirmed_at is not null)$$;
create function public.hwc_chat_open(t uuid) returns boolean language sql stable security definer set search_path='' as
$$select not exists(select 1 from public.hwc_chat where user_id=t and blocked)$$;
create function public.hwc_chat_touch() returns trigger language plpgsql security definer set search_path='' as
$$begin insert into public.hwc_chat(user_id,name,last,updated_at) values(new.user_id,(select concat_ws(' ',first_name,last_name) from public.profiles where id=new.user_id),case new.kind when 'text' then left(new.body,60) when 'image' then '📷' else '🎤' end,now()) on conflict(user_id) do update set name=excluded.name,last=excluded.last,updated_at=now();return new;end$$;
create trigger hwc_chat_touch after insert on public.hwc_chat_msg for each row execute function public.hwc_chat_touch();
create function public.hwc_chat_read(t uuid) returns void language sql security definer set search_path='' as
$$update public.hwc_chat_msg set read_at=now() where user_id=t and read_at is null and ((from_admin and t=auth.uid()) or (not from_admin and public.hwc_chat_admin()))$$;
revoke execute on function public.hwc_chat_admin(),public.hwc_chat_open(uuid),public.hwc_chat_read(uuid),public.hwc_chat_touch() from public,anon;
grant execute on function public.hwc_chat_admin(),public.hwc_chat_open(uuid),public.hwc_chat_read(uuid) to authenticated;
alter table public.hwc_chat enable row level security;
alter table public.hwc_chat_msg enable row level security;
create policy s on public.hwc_chat for select to authenticated using(user_id=auth.uid() or public.hwc_chat_admin());
create policy u on public.hwc_chat for update to authenticated using(public.hwc_chat_admin()) with check(public.hwc_chat_admin());
create policy s on public.hwc_chat_msg for select to authenticated using(user_id=auth.uid() or public.hwc_chat_admin());
create policy i on public.hwc_chat_msg for insert to authenticated with check((from_admin and public.hwc_chat_admin()) or (not from_admin and user_id=auth.uid() and public.hwc_chat_open(user_id)));
insert into storage.buckets(id,name,public,file_size_limit) values('hwc-chat','hwc-chat',false,5242880);
create policy hwc_chat_files_read on storage.objects for select to authenticated using(bucket_id='hwc-chat' and ((storage.foldername(name))[1]=auth.uid()::text or public.hwc_chat_admin()));
create policy hwc_chat_files_add on storage.objects for insert to authenticated with check(bucket_id='hwc-chat' and (public.hwc_chat_admin() or ((storage.foldername(name))[1]=auth.uid()::text and public.hwc_chat_open(auth.uid()))));