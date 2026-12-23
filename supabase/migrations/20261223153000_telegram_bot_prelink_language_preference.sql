alter table public.hewad_bot_recipients
  add column if not exists language text not null default 'ps'
  check (language in ('ps', 'fa', 'en', 'ar'));
