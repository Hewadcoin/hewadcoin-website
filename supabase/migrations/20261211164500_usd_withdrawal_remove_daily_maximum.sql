-- Approved USD withdrawal policy: keep the 6% fee and 5 USD minimum,
-- remove both per-request and rolling 24-hour maximums, and retain BEP20 only.
UPDATE public.withdrawal_policy_settings
SET fee_rate = 0.06,
    no_fee = false,
    min_amount = 5,
    no_minimum = false,
    max_amount = 0,
    no_maximum = true,
    max_24h_amount = 0,
    no_rolling_24h_maximum = true,
    updated_at = now()
WHERE asset = 'USD';
