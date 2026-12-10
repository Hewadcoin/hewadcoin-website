
create table if not exists public.admin_bot_report_destinations (
  chat_id bigint primary key,
  bot_key text not null default 'control' check (bot_key = 'control'),
  chat_title text,
  configured_by uuid not null references auth.users(id),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_bot_report_destinations enable row level security;
revoke all on public.admin_bot_report_destinations from anon, authenticated;
grant all on public.admin_bot_report_destinations to service_role;

create or replace function public.admin_bot_register_report_group(
  p_telegram_user_id bigint,
  p_chat_id bigint,
  p_chat_title text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner constant uuid := '2d92f1b7-5134-4026-837f-fb3056923a04'::uuid;
begin
  if p_chat_id is null or p_chat_id >= 0 then
    raise exception 'A Telegram group or supergroup chat is required';
  end if;
  if not exists (
    select 1 from public.hewad_bot_telegram_links l
    where l.bot_key = 'control' and l.user_id = v_owner
      and l.telegram_user_id = p_telegram_user_id and l.status = 'active'
  ) then
    raise exception 'Only the linked Super Admin can register a report group';
  end if;
  insert into public.admin_bot_report_destinations(chat_id,bot_key,chat_title,configured_by,active,created_at)
  values (p_chat_id,'control',nullif(left(trim(coalesce(p_chat_title,'')),160),''),v_owner,true,now())
  on conflict (chat_id) do update
    set bot_key=excluded.bot_key,chat_title=excluded.chat_title,
        configured_by=excluded.configured_by,active=true,created_at=now();
  return jsonb_build_object('ok',true,'chat_id',p_chat_id,'chat_title',p_chat_title);
end;
$function$;

create or replace function public.admin_bot_report_group_targets()
returns table(chat_id bigint, chat_title text)
language sql
stable
security definer
set search_path = ''
as $function$
  select d.chat_id,d.chat_title from public.admin_bot_report_destinations d
  where d.bot_key='control' and d.active=true order by d.created_at asc;
$function$;

revoke all on function public.admin_bot_register_report_group(bigint,bigint,text) from public,anon,authenticated;
revoke all on function public.admin_bot_report_group_targets() from public,anon,authenticated;
grant execute on function public.admin_bot_register_report_group(bigint,bigint,text) to service_role;
grant execute on function public.admin_bot_report_group_targets() to service_role;
