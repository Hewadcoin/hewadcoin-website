begin;
-- Price changes already create a global public.notifications system_announcement.
-- That notification trigger fans the announcement out to linked Telegram users.
-- Remove the additional direct outbox trigger to prevent duplicate Telegram messages.
drop trigger if exists hwc_telegram_hdc_price_change on public.exchange_rate_history;
drop function if exists private.hwc_enqueue_telegram_hdc_price_change();
commit;
