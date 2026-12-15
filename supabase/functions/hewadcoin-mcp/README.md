# HEWAD COIN Custom MCP Server

This Edge Function exposes a small, read-only MCP toolset for the currently authenticated HEWAD COIN member.

## Endpoint

After deployment:

`https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewadcoin-mcp`

## Tools

- `get_my_profile`
- `get_my_wallet_summary`
- `list_my_recent_transactions`
- `list_my_staking_positions`
- `get_my_kyc_status`

Every query is explicitly filtered to the authenticated user's UUID. Queries use the user's Supabase client, so existing RLS policies remain in force. The server does not use a service-role key and has no write, delete, admin, or financial-operation tools.

## Production prerequisites

1. Enable Supabase Auth OAuth 2.1 and dynamic client registration only after reviewing the redirect and consent configuration.
2. Configure an authorization consent page on the existing HEWAD COIN site and require explicit user approval.
3. Confirm the project's JWT signing key is asymmetric (ES256 or RS256), as required by the Supabase MCP authentication middleware.
4. Review the requested OAuth scopes and ensure users can revoke authorized clients.
5. Deploy this function only after the PR has been reviewed and the OAuth prerequisites are ready.

Do not expose a Supabase service-role key to Claude or to this function.
