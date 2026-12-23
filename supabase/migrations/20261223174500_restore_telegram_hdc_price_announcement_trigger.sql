begin;
-- Keep the existing website-wide HDC/USD announcement trigger.
-- It creates a public system notification, which the Telegram notification
-- pipeline fans out to linked users in their selected language.
drop trigger if exists hwc_telegram_hdc_price_announcement on public.exchange_rate_history;
create trigger hwc_telegram_hdc_price_announcement
after insert on public.exchange_rate_history
for each row execute function private.hwc_enqueue_telegram_hdc_price_announcement();
commit;
