begin;

-- Notify the Control Telegram Bot when a withdrawal request is created or its
-- status changes. This is separate from the member-facing transaction outbox.
create or replace function private.hwc_notify_admin_bot_withdrawal_request()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_secret text;
  v_event_type text;
begin
  if tg_op = 'UPDATE' and old.status is not distinct from new.status then
    return new;
  end if;

  select decrypted_secret
    into v_secret
    from vault.decrypted_secrets
   where name = 'admin_bot_notification_secret'
   limit 1;

  if v_secret is null or length(v_secret) < 32 then
    raise warning 'Admin Telegram notification secret is unavailable; withdrawal notification was not dispatched.';
    return new;
  end if;

  v_event_type := case when tg_op = 'INSERT' then 'INSERT' else 'UPDATE' end;

  perform net.http_post(
    url := 'https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-admin-bot-notify',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-admin-notify-secret', v_secret
    ),
    body := jsonb_build_object(
      'type', v_event_type,
      'table', tg_table_name,
      'record', to_jsonb(new),
      'old_record', case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end
    ),
    timeout_milliseconds := 10000
  );

  return new;
exception when others then
  -- Never block or roll back a valid withdrawal request because Telegram is
  -- temporarily unavailable. Keep the database transaction authoritative.
  raise warning 'Admin Telegram withdrawal notification dispatch failed: %', sqlerrm;
  return new;
end;
$function$;

drop trigger if exists hwc_admin_bot_withdrawal_notify on public.withdrawal_requests;

create trigger hwc_admin_bot_withdrawal_notify
after insert or update of status on public.withdrawal_requests
for each row
execute function private.hwc_notify_admin_bot_withdrawal_request();

commit;
