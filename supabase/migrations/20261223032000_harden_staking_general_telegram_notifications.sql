
begin;
revoke all on function private.hwc_enqueue_telegram_staking_approved() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_staking_daily_result() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_staking_profit_payout() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_staking_completed() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_referral_member_kyc() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_referral_commission() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_auth_security() from public,anon,authenticated;
revoke all on function private.hwc_enqueue_telegram_system_announcement() from public,anon,authenticated;
commit;
