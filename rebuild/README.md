# HEWAD COIN — Rebuild foundation

This folder is an isolated rebuild preview inside the existing `Hewadcoin/hewadcoin-website` repository. It does not replace the production entry point and is not wired to the production Supabase project.

## Step 1 delivered here

- A small, responsive gold/black startup screen and application shell.
- A persistent mobile-first bottom navigation frame.
- Route-level placeholders for Home, Wallet, Support and Profile.
- A bounded feature-loader contract with single-flight loading, explicit feature registration, initialization timeout, and route cleanup hook.
- Browser history handling for in-app route changes.
- Startup failure and retry states.

## Safety boundaries

- The current production `index.html` and all existing feature files remain unchanged.
- No Supabase URL/key, Auth session, database table, RPC, storage bucket, Edge Function, secret, payment flow or user data is accessed or changed.
- Wallet, deposit, withdrawal, staking and admin actions are intentionally not simulated.
- This preview is not yet a replacement for the production site.

## Next work

1. Compare this shell against approved screenshots of the live app on Android and desktop.
2. Add automated startup/navigation tests, including back/forward, repeated taps, module download failure and initialization timeout.
3. Inventory the current homepage iframe and startup dependencies, then map each existing feature to a module contract.
4. Only after approval, connect authentication/session restoration. Financial modules remain out of scope until their backend contracts and idempotency behavior are verified.

## Preview

Run `rebuild/index.html` from a local static server using this backup branch. It is not published to GitHub Pages yet; the live deployment continues to serve the original root `index.html`.
