# Restore and recovery notes

This backup workflow stores one verified full-backup ZIP inside an encrypted Restic snapshot in Google Drive. It does not automatically restore production.

1. Stop and preserve the affected production project. Do not experiment on it.
2. Configure the same rclone Google Drive remote and Restic password on a trusted recovery machine.
3. Run `restic snapshots` and select the required snapshot by its backup time.
4. Restore the snapshot to an isolated folder with `restic restore <SNAPSHOT_ID> --target ./recovery-test`.
5. Locate the `HEWAD-COIN-FULL-BACKUP-*.zip` in the restored folder and extract it into a separate isolated directory.
6. Verify `manifest.json`, project reference, Git commit, file counts, sizes and SHA-256 checksums before using any content.
7. Restore the PostgreSQL dump into a separate temporary Supabase project using a tested, version-compatible procedure. Managed schemas and Supabase-specific objects require special handling; do not assume a plain pg_restore recreates an entire Supabase project.
8. Restore Storage object bytes to matching bucket names and paths, then verify object counts and checksums.
9. Restore the GitHub repository source only through a reviewed deployment process. Reconfigure and verify Auth settings/providers/redirect URLs, RLS, extensions, Realtime, Edge Functions, secrets, SMTP, integrations, project settings, and API keys separately.
10. Run application-level checks for login, admin permissions, balances, staking, deposits, withdrawals, KYC, support attachments, and audit history.
11. Only after a successful recovery drill and explicit approval should production recovery be considered.

Never put database passwords, service-role keys, OAuth tokens, or Restic passwords into the ZIP in plaintext. The current workflow intentionally excludes common local credential files. The workflow currently creates backups only; it does not perform a production restore.
