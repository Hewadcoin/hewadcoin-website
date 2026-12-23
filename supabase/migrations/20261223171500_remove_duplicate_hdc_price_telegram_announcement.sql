begin;

-- HDC price changes are now delivered by the localized outbox event.
-- Remove the older USD-only announcement trigger to prevent duplicate messages.
drop trigger if exists hwc_telegram_hdc_price_announcement on public.exchange_rate_history;

commit;