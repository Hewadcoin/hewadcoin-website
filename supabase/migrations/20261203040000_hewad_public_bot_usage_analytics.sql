-- Owner-only usage analytics for the public HEWAD COIN Telegram bot.
create table if not exists public.hewad_public_bot_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_key text not null default 'other',
  created_at timestamptz not null default now()
);
create index if not exists hewad_public_bot_usage_created_idx on public.hewad_public_bot_usage(created_at desc);
create index if not exists hewad_public_bot_usage_user_created_idx on public.hewad_public_bot_usage(user_id,created_at desc);
alter table public.hewad_public_bot_usage enable row level security;
revoke all on public.hewad_public_bot_usage from public, anon, authenticated;
grant insert on public.hewad_public_bot_usage to service_role;
grant usage, select on sequence public.hewad_public_bot_usage_id_seq to service_role;

create or replace function public.hewad_public_bot_admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_total bigint;
  v_linked bigint;
  v_active_7d bigint;
  v_active_30d bigint;
  v_messages_30d bigint;
  v_messages_today bigint;
begin
  if not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can view public Bot statistics.' using errcode='42501';
  end if;

  select count(*) into v_total from public.profiles;
  select count(distinct user_id) into v_linked from public.telegram_account_links;
  select count(distinct user_id) into v_active_7d
    from public.hewad_public_bot_usage where created_at >= now() - interval '7 days';
  select count(distinct user_id) into v_active_30d
    from public.hewad_public_bot_usage where created_at >= now() - interval '30 days';
  select count(*) into v_messages_30d
    from public.hewad_public_bot_usage where created_at >= now() - interval '30 days';
  select count(*) into v_messages_today
    from public.hewad_public_bot_usage
    where created_at >= date_trunc('day', now() at time zone 'Asia/Kabul') at time zone 'Asia/Kabul';

  return jsonb_build_object(
    'total_users', v_total,
    'linked_users', v_linked,
    'unlinked_users', greatest(v_total - v_linked, 0),
    'active_7d', v_active_7d,
    'active_30d', v_active_30d,
    'messages_30d', v_messages_30d,
    'messages_today', v_messages_today
  );
end;
$$;
revoke all on function public.hewad_public_bot_admin_stats() from public, anon;
grant execute on function public.hewad_public_bot_admin_stats() to authenticated;
