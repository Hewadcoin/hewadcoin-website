# HEWAD COIN Custom MCP Server

A user-authenticated, read-only MCP endpoint for HEWAD COIN. Each MCP request is authenticated by Supabase Auth and queries only the currently signed-in member's own records.

## MCP endpoint

`https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewadcoin-mcp`

## Tools

- `get_my_profile` — basic profile fields and the signed-in user's email.
- `get_my_wallet_summary` — the signed-in user's HDC, USD, and AFN balances.
- `list_my_recent_transactions` — recent transaction summaries for that user.
- `list_my_staking_positions` — that user's non-deleted staking positions.
- `get_my_kyc_status` — latest KYC status and dates only; no ID numbers or document paths.

All database queries use the authenticated user's Supabase client and an explicit user ID filter. Existing RLS remains enabled. There are no write, delete, admin, transfer, deposit, withdrawal, or balance-adjustment tools. The function does not use a service-role key.

## OAuth consent page

The static consent page is at:

`https://hewadcoin.github.io/hewadcoin-website/oauth/consent/`

It reuses the existing Supabase Auth session on the HEWAD COIN site origin. If the member is not signed in, it asks them to sign in with the existing account, then shows the requesting client and requested scopes before allowing approval or denial.

## Required Supabase Cloud setup

Do not consider the connector ready until these settings are checked in the Supabase Dashboard:

1. Open **Authentication → OAuth Server** and enable OAuth 2.1.
2. Set **Authorization Path** to `/oauth/consent/`.
3. Keep dynamic client registration disabled unless there is a reviewed need to enable it.
4. Confirm the project's Site URL is the deployed HEWAD COIN website base URL, including its GitHub Pages repository path.
5. Use an asymmetric JWT signing key (ES256 recommended or RS256) before enabling OIDC ID tokens.
6. Confirm exact OAuth client redirect URIs are approved by the OAuth client flow.

The `[auth.oauth_server]` block in `config.toml` records the intended self-hosted/local configuration; the hosted project's Dashboard setting must still be enabled and verified.

## Deployment order

1. Merge and deploy the GitHub Pages update containing the consent page.
2. Enable/configure OAuth 2.1 in Supabase Cloud and verify the consent page URL loads.
3. Deploy `hewadcoin-mcp` Edge Function.
4. Test OAuth discovery, sign-in, approval, denial, and all five read-only tools with a non-admin test account.
5. Only then add the MCP endpoint to Claude.

Never send Supabase secret/service-role keys to Claude or place them in website code.
