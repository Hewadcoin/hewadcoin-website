-- Forward each important admin activity record to the HEWAD COIN Control Bot.
-- public.admin_activity_logs remains the central source for the website activity board.
drop trigger if exists hwc_admin_bot_notify_activity_logs on public.admin_activity_logs;
create trigger hwc_admin_bot_notify_activity_logs
after insert on public.admin_activity_logs
for each row
execute function private.hwc_dispatch_admin_bot_event();
