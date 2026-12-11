# HEWAD COIN — Rebuild architecture and release rules
Date: 2026-12-11
Target: existing repository and existing Supabase project; no new production project.

## Product direction
Rebuild the existing HEWAD COIN experience incrementally, using the current gold/black visual identity as the design reference. Keep the existing production app, GitHub repository, Supabase project and automated payment infrastructure. A rebuild is not permission to reset or replace financial data.

## Important architectural decision
Use one stable HTML entry point and a small, reliable application shell, with feature areas isolated behind explicit module boundaries. Do not concatenate every feature's JavaScript into one giant inline HTML document: that creates a huge parse/execute task, makes a single syntax error capable of breaking the entire app, prevents effective caching, and increases mobile startup risk. The user-facing app can still be delivered from the existing single-page website and existing GitHub Pages deployment. Feature modules should be loaded only when needed, with a small set of truly critical startup dependencies.

## Runtime and freeze-prevention requirements
1. The first paint must be a lightweight, interactive shell; optional feature modules must not block it.
2. Distinguish downloaded, evaluated, initialized, ready, and failed. A script load event alone does not prove that its feature initialized successfully.
3. Avoid one global Promise.all gate over every feature. Boot authentication and shell first; lazy-load noncritical routes when opened.
4. Use a single-flight loader per module. If a module is already loading, callers await the same promise; never treat an in-flight script as initialized.
5. Resolve module identity by stable logical ID and version, not only basename. Detect conflicting duplicate registrations.
6. Each module has bounded initialization time, explicit error state, retry behavior and a user-readable fallback. A failed optional module must not freeze unrelated routes.
7. Keep Supabase session restoration and core auth bounded. Do not wait indefinitely for admin checks, profile enrichment, analytics or optional remote services.
8. Use one lifecycle-managed event binding per feature; avoid repeated document-wide listeners and observers. Every observer, listener and timer must have teardown/cleanup.
9. MutationObservers must watch the smallest possible subtree and batch work; no repeated full-document scans on every mutation.
10. Avoid unbounded polling, recursive retries, repeated Supabase queries, duplicate auth subscriptions and synchronous heavy DOM work.
11. Add route-level error boundaries and a safe recovery path that does not destroy the current session or form state.
12. Track performance/error telemetry without collecting passwords, tokens, wallet private keys, KYC images or payment secrets.
13. Respect Android browser back, viewport/safe areas, touch targets, reduced motion, and small screens.
14. All user-facing actions must have loading, success, empty and failure states; prevent double submissions and duplicate financial requests.

## Design system
- Preserve the recognizable HEWAD COIN gold/black visual identity, metallic gold emblem and existing dark/light theme behavior.
- Use consistent tokens for backgrounds, text, gold accent, success/warning/error, borders, radii, spacing, typography, shadows and focus states.
- Mobile-first layout, readable forms, compact cards, horizontal-scroll tables where appropriate.
- Do not add duplicate Home/Back/Return buttons. Keep primary navigation persistent; Android system back navigates one route at a time.
- Preserve English/Pashto language support and existing theme preferences.
- A visual change must be checked against reference screenshots at phone and desktop widths.

## Feature module contract
Each feature must declare stable module ID and version; owned routes; required and optional dependencies; initialization and explicit readiness; cleanup for events/observers/timers; Supabase tables/RPCs/Storage/Edge Functions used; loading/empty/success/error states; role/RLS assumptions; mobile and desktop acceptance tests.

## Financial and security invariants
- Never change user balances by direct client-side arithmetic or client-only trust.
- Never bypass existing server-side RPC authorization, RLS, audit triggers or idempotency protections.
- Never issue a second credit for the same on-chain transaction/event.
- Never expose service-role keys, BSC extended private keys, bot tokens, webhook secrets, recovery codes or private KYC files.
- Preserve all existing Auth users, profiles, wallet balances, ledger entries, deposit/withdrawal records, staking positions, referral history, KYC records, notifications, support conversations and audit history.
- Do not change production Edge Functions, cron jobs, webhook URLs, storage policies or database schema as part of frontend-only work.
- Payment and balance flows require explicit end-to-end tests in staging before production release.

## Required build order
0. Freeze current baseline: backup branch, design references, route map, dependency map and verified restorable data backup.
1. App shell, startup/loading, route lifecycle, module loader, error/retry states and navigation.
2. Authentication: welcome, signup, login, recovery and session restoration.
3. KYC complete flow and document upload/review.
4. Member dashboard, header, theme, language and navigation.
5. Wallet and transaction history.
6. Deposit: BSC automatic and AFN manual; preserve watcher/provisioner/sweep pipeline.
7. Withdrawal and Binance UID.
8. Send/convert.
9. Staking, positions, mining and gifts.
10. Referral and ambassador.
11. Notifications, support and personal chat.
12. Admin Control, permissions, user/KYC/balance/payment/referral/site controls, audit and bot management.
13. Full regression, Android device testing, performance testing and reversible production cutover.

## Definition of done for each step
A step is not complete until all screens and states match the approved reference design; all actions work with intended backend contracts in a safe test environment; no console errors, unhandled rejections, duplicate listeners or stuck loading states remain; network requests are bounded and retries cannot duplicate a financial action; Android Chrome and desktop smoke tests pass; unaffected features pass regression; and the user approves the step before proceeding.

## Current step
Step 1: map and redesign the startup shell/runtime contract first, because the existing site has a history of splash-screen stalls and app freezes. Do not deploy any loader replacement to production until it passes isolated tests.

## Step 1 source findings and isolated preview (2026-12-11)

Read-only inspection of the existing root `index.html` confirms the production shell currently:
- embeds the homepage in an iframe;
- waits for a list of 46 first-party scripts before making the iframe visible;
- assigns each dynamically added required script a 30-second watchdog;
- treats an already-present script tag as complete without proving that the feature initialized and became ready;
- uses one global critical-failure list, so a feature failure can prevent the entire app from being revealed.

These are concrete architectural risks that can explain long startup waits, but they are not yet a proven root cause of every reported freeze. Device/network traces and authenticated Android reproduction are still required.

An isolated preview has now been added under `rebuild/` on the backup branch:
- `rebuild/index.html`
- `rebuild/assets/app-shell.css`
- `rebuild/assets/app-shell.js`
- `rebuild/README.md`

The preview implements only the Step 1 shell foundation: startup state, retry state, persistent navigation, browser history handling, and a single-flight feature loader with explicit registration and bounded initialization. It is not connected to Supabase and does not simulate member or financial operations. The production root `index.html` remains unchanged.

**Validation still required:** browser execution tests, Android Chrome tests, back/forward and repeated-tap tests, module network/initialization failure tests, and screenshot comparison against the live site. Do not merge or deploy this preview to production until those checks and user approval are complete.
