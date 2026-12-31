# Restore and recovery notes

1. Stop and preserve the affected production project. Do not experiment on it.
2. Restore the Restic snapshot into an isolated, access-controlled recovery machine.
3. Restore the PostgreSQL dump into a separate temporary Supabase project using a tested, version-compatible procedure. Managed schemas and Supabase-specific objects require special handling; do not assume a plain pg_restore recreates an entire Supabase project.
4. Restore Storage object bytes to matching bucket names and paths, then verify object counts and checksums.
5. Reconfigure and verify Auth settings/providers/redirect URLs, RLS, extensions, Realtime, Edge Functions, secrets, SMTP, integrations, project settings, and API keys separately.
6. Run application-level checks for login, admin permissions, balances, staking, deposits, withdrawals, KYC, support attachments, and audit history.
7. Only after a successful recovery drill and explicit approval should production recovery be considered.

The workflow currently creates backup snapshots only. It does not perform a production restore.
