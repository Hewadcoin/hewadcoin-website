create table public.hwc_site_control(key text primary key,status text not null check(status in('enabled','disabled','soon','hidden')),updated_at timestamptz default now());
create table public.hwc_site_log(id bigint generated always as identity primary key,at timestamptz default now(),email text,key text,old text,new text);
alter table public.hwc_site_control enable row level security;
alter table public.hwc_site_log enable row level security;
create policy r on public.hwc_site_control for select using(true);
create policy i on public.hwc_site_control for insert to authenticated with check(public.hwc_chat_admin());
create policy u on public.hwc_site_control for update to authenticated using(public.hwc_chat_admin()) with check(public.hwc_chat_admin());
create policy r on public.hwc_site_log for select to authenticated using(public.hwc_chat_admin());
create function public.hwc_site_audit() returns trigger language plpgsql security definer set search_path='' as
$$begin insert into public.hwc_site_log(email,key,old,new) values(auth.jwt()->>'email',new.key,case when tg_op='UPDATE' then old.status else 'enabled' end,new.status);return new;end$$;
revoke execute on function public.hwc_site_audit() from public,anon,authenticated;
create trigger hwc_site_audit after insert or update on public.hwc_site_control for each row execute function public.hwc_site_audit();