# HEWAD COIN — Pre-rebuild inventory
Date: 2026-12-11
Reference branch: `backup/pre-rebuild-2026-12-11`
Production repository: `Hewadcoin/hewadcoin-website`
Production Supabase project: `hewadcoin-main` (`qjclffmzkqfgqbbawhaz`)

## Safety boundary
- This document is an inventory only. No production data, schema, RLS policy, storage object, Edge Function, secret, bot integration, or deployment setting was changed.
- The GitHub backup branch was created from production commit `be7b2b658e8b88c16953599e90efa76c9dc882c8`.
- A Git branch is not a database backup. A separate verified Supabase backup/export is still required before any destructive work.
- Supabase project status observed: ACTIVE_HEALTHY, Postgres 17.12, region ap-southeast-2.
- Do not delete or reset the production Supabase project, tables, migrations, functions, buckets, Auth users, or data during the frontend rebuild.

## Current repository inventory
- 217 tracked blob files were returned in the backup branch tree.
- Main entry: `index.html` (724 lines).
- Main frontend modules include:
  - Authentication and onboarding: `hewad-signup-final.js`, `hewad-signup-polish.js`, `hewad-phone-validation.js`, `hewad-password-recovery.js`, `hewad-change-password.js`.
  - KYC: `hewad-kyc-four-step.js`, `hewad-kyc-integration.js`, `hewad-kyc-action-router.js`.
  - Wallet and payments: `hewad-main-wallet.js`, `hewad-bsc-deposit.js`, `hewad-afn-manual-deposit.js`, `hewad-afn-wallet.js`, `hewad-withdraw-production.js`, `hewad-send-hewad.js`, `hewad-convert-live.js`, `hewad-binance-uid-dashboard.js`.
  - Staking and earning: `hewad-staking-production.js`, `hewad-staking-navigation.js`, `hewad-position-management.js`, `hewad-mining-production.js`, `hewad-gift-admin.js`, `hewad-gift-telegram.js`.
  - Referrals and profile: `hewad-referral-system.js`, `hewad-profile-upgrade.js`, `hewad-leaderboard.js`.
  - Administration: `hewad-admin-control-panel.js`, `hewad-admin-management.js`, `hewad-admin-deposit-management.js`, `hewad-admin-bot-management.js`, `hewad-user-management-upgrade.js`, `hewad-site-control.js`.
  - Communication: `hewad-notification-center.js`, `hewad-support-system.js`, `hewad-support-system.css`, `hewad-personal-chat.js`, `hewad-ai-web-assistant.js`.
  - Shared UI/runtime: `hewad-theme.js`, `hewad-full-site-language.js`, `hewad-home-header-polish.js`, `hewad-page-layout-unifier.js`, `hewad-dashboard-card-visibility.js`, `hewad-dashboard-language-button.js`, `hewad-global-back-navigation.js`, `hewad-runtime-reliability.js`, `hewad-ui-fixes.js`, `hewad-enhancements.js`.
- Existing previews/recovery copies are present under `preview/`, `dashboard-recovery-preview/`, `site-recovery-preview/`, and `withdraw-preview/`. These must be classified before removal; some may contain unique UI or recovery code.
- Existing Supabase function sources and migrations are under `supabase/functions/` and `supabase/migrations/`.

## Visual and interaction inventory (source-code verified; screenshots still needed)
1. **Startup / shell:** custom splash screen, gold coin H emblem, “Hewad coin is your Future”, candle/chart decoration, circular progress ring, percentage and retry/error states. App shell includes dashboard route recovery hooks and language/theme handling.
2. **Signup / login / recovery:** signup fields and country calling-code/flag behavior; login and password recovery/change modules. Full rendered signup/login screenshots and every validation state remain to be captured.
3. **KYC:** four-step overlay and progress UI; document-type selection (Tazkira or passport); personal/document number and date-of-birth fields; country/province/district residence; document photo upload/camera/gallery; preview/remove; final review/edit; submit and status/rejection/approved states. Uploads go to private `kyc-documents` storage.
4. **Wallet:** USD, AFN, HDC balances; wallet service shortcuts; receive HDC details/copy; transaction history with incoming/outgoing filters, counts, expandable transaction details; AFN and USDT deposit routes.
5. **BSC/USDT automatic deposit:** deposit hero, QR code, assigned address and copy action, minimum and confirmation indicators, deposit history/refresh. Backed by address provisioner, watcher, key audit and sweep worker functions; database event, scanner state and sweep-job tables.
6. **AFN manual deposit:** three-step flow — enter AFN amount and see HDC rate/fee/net calculation; choose HesabPay recipient, copy number, upload receipt and preview; review and submit. Includes success state and admin request/review interface with receipt preview and AI proof-analysis/fingerprint checks.
7. **Withdrawals:** USDT/BEP20 and Binance UID paths; address/UID, amount, fee/net calculation, review/edit, confirmation/success and history. Admin pages include request review, method buckets, analytics/history, fee/min/max/rolling-limit settings and conversion-fee settings.
8. **Staking:** 360-day HDC plan, available balance/max amount, start form, project overview, member summary, positions, profit history and unlock request. Admin position management, search/details/actions, minimum setting and profit/loss distribution/history.
9. **Referral / Ambassador:** referral center, levels and level details, member profile, invite/network information and commissions. Admin referral management includes leaders, blocked leaders, leader detail/history, levels and percentages, distribution settings, members, statistics and history. Ambassador applications/accounts/proofs/commissions are separate modules/tables.
10. **Admin Control:** dashboard and permission-aware modules for users, KYC, balance management, exchange rates, deposits, withdrawals, staking/positions, referral, gift, admin roster/permissions, audit and activity notifications, site/dashboard feature controls, bot management and support inbox. Existing permission system and Super Admin authority must be preserved.
11. **Notifications:** separate member notification center with search/filter, read state and distinct deposit/withdrawal/other visual categories. Admin activity feed has detailed actor/target/process/action records and owner-only bulk archive controls.
12. **Support / chat:** Telegram, email, AI and website support entry points; website tickets, message threads, read receipts, attachments, voice recording, admin inbox/replies, plus separate personal chat module.
13. **Other member features:** mining daily stats/clicks, gifts and gift claims, Binance UID, leaderboard, profile/avatar, language and dark/light theme.
14. **Telegram bots:** public/AI/admin bot connections, scoped permissions, access codes, confirmation flows, broadcasts/recipients, usage analytics and admin notifications. Bot UI/configuration and webhook secrets need a separate secure mapping.

## Supabase production inventory
- Observed project status: ACTIVE_HEALTHY.
- Database schema: Postgres 17.12.
- Inventory returned 77 public base tables plus 10 storage-system tables (87 total in the queried public/storage schemas).
- 194 migration records were reported by the project migration inventory in the earlier audit; re-count and reconcile against repository migration files before any schema deployment.
- Public table groups include profiles/roles; wallets and wallet_transactions; KYC; deposit and withdrawal requests; BSC addresses/events/scanner/sweep jobs; AFN-HDC deposit requests and proof fingerprints; staking plans/positions/daily batches/results; referral and ambassador; gift/mining; notifications/support/personal chat; admin permissions/audit/activity; Telegram bot connections/permissions/settings; site feature controls.
- RLS is enabled on the listed public tables; the inventory contains owner/admin-specific policies. Preserve and review every policy before changing client access.
- Storage buckets observed (all private): `afn-hdc-deposit-proofs`, `kyc-documents`, `profile-photos`, `support-attachments`, `transaction-proofs`.
- Important trigger families include KYC identity/status guards, wallet/admin activity audit, deposit/withdrawal notifications and eligibility guards, staking/referral commissions, support read guards, and Telegram bot notifications.
- Database row estimates showed non-empty production data in profiles, wallets, wallet_transactions, KYC, deposits, withdrawals, staking, notifications, support, bot, referral, and audit tables. Estimates are approximate, not authoritative financial balances.

## Automatic deposit components to preserve
- Edge Functions include BSC deposit address provisioning, deposit watcher, key audit and sweep worker. Matching frontend and SQL objects include `hewad-bsc-deposit.js`, `bsc_deposit_addresses`, `bsc_deposit_events`, `bsc_deposit_scanner_state`, `bsc_deposit_sweep_jobs`, and `bsc_sweep_worker_lock`.
- Also preserve the AFN manual deposit workflow, private receipt bucket, proof fingerprinting, review RPCs, admin notifications and any required secrets/webhook configuration.
- Never expose private keys, service-role keys, bot tokens, webhook secrets, seed phrases or raw KYC documents in this inventory.

## Required work before deleting/replacing anything
1. Obtain a verified Supabase backup/export including database, Auth users, Storage objects and configuration; confirm restore procedure.
2. Securely inventory Edge Function source/config and required secrets without printing secret values.
3. Capture full-page and mobile screenshots of every member/admin route and all form states from the live site; compare with source modules.
4. Build a complete route/feature -> JS/CSS -> RPC/table/storage/function dependency matrix.
5. Reproduce current visual system in a staging frontend and test login, KYC, balances, deposit (including idempotency), withdrawal, staking, referral, admin permissions, support, Telegram and browser back on Android.
6. Keep current production frontend and Supabase running until the replacement passes acceptance tests. Deploy by reversible cutover; do not modify financial data as part of frontend replacement.

## Explicitly not done
- No database deletion, reset, migration, schema modification or production data update.
- No Edge Function deployment or modification.
- No secret read, rotation or change.
- No storage object/bucket change.
- No GitHub main-branch frontend replacement or deployment.
- No claim that a full database backup or full visual screenshot audit has been completed.

## Live Edge Function inventory (read-only check)
All 15 Edge Functions reported ACTIVE at audit time:
- `hewad-admin-password-reset` (v23)
- `hewad-ai-telegram` (v40)
- `hewad-telegram-link` (v68)
- `hewad-bsc-key-audit` (v8)
- `hewad-gemini-diagnostic` (v6)
- `hewad-account-deletion-worker` (v1)
- `hewad-admin-telegram` (v36)
- `hewad-bsc-deposit-address` (v13)
- `hewad-bsc-deposit-watcher` (v14)
- `hewad-bsc-sweep-worker` (v16)
- `hewad-bsc-deposit-provisioner` (v8)
- `hewad-ai-web` (v15)
- `hewad-account-deletion-request` (v1)
- `hewad-ai-security-monitor` (v6)
- `hewad-admin-bot-notify` (v40)

The four BSC deposit function sources were retrieved read-only for dependency review. Secret values were not requested or displayed. The production function versions remain unchanged.
