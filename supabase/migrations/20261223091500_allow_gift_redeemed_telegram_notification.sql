begin;

-- The Gift redemption trigger already enqueues gift_redeemed events.
-- Keep the outbox allow-list aligned with the notification worker.
alter table private.telegram_transaction_notification_outbox
  drop constraint if exists telegram_transaction_notification_outbox_event_type_check;

alter table private.telegram_transaction_notification_outbox
  add constraint telegram_transaction_notification_outbox_event_type_check
  check (event_type in (
    'deposit_pending','deposit_completed','deposit_rejected',
    'withdrawal_requested','withdrawal_completed','withdrawal_rejected',
    'transfer_sent','transfer_received','convert_completed',
    'staking_approved','staking_profit_distribution','staking_loss_distribution','staking_completed',
    'referral_member_kyc_approved','referral_commission_received',
    'account_password_changed','account_email_changed','system_announcement',
    'gift_redeemed'
  ));

commit;
