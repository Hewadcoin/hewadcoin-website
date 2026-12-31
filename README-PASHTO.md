# HEWAD COIN Backup

This repository workflow is a backup starter, not a verified disaster-recovery system yet.

## Schedule
Runs at 19:30 UTC, corresponding to 00:00 in Afghanistan/Kabul. GitHub scheduled workflows can be delayed; this is not an exact-time guarantee.

## Required GitHub Actions secrets
Add these under Repository Settings → Secrets and variables → Actions:
- SUPABASE_DB_URL: PostgreSQL connection string with a role permitted to dump the required database objects.
- SUPABASE_URL: project URL.
- SUPABASE_SERVICE_ROLE_KEY: service-role key, stored only as a GitHub secret. Never place it in source files or chat.
- RESTIC_PASSWORD: a long, unique password; keep a separate offline copy.
- RCLONE_CONFIG_B64: base64-encoded rclone configuration for a Google Drive remote named "drive".

## What this workflow does
- Creates a PostgreSQL custom-format dump using pg_dump 17.
- Downloads object bytes from Supabase Storage buckets.
- Preserves the repository's supabase/ source directory and backup docs when present.
- Stores encrypted, deduplicated Restic snapshots in Google Drive.
- Keeps 14 daily, 8 weekly and 12 monthly snapshots.

Each Restic snapshot is a complete restore point; deduplication avoids re-uploading unchanged data blocks. This is not row-level incremental replication.

## Important limitations — read before enabling
- A successful pg_dump is not proof that every Supabase-managed schema, Auth credential/identity, Storage metadata, project setting, secret, Realtime configuration, Edge Function deployment, or integration can be restored to a new project.
- The Storage export script must be validated against this project's bucket listing and nested-folder behavior. Check its manifest and compare object counts and byte totals with Supabase before relying on it.
- Edge Function source is copied only if it exists in this Git repository. Deployed secrets and dashboard-only configuration are not exported.
- This workflow does not restore anything. Never restore into production until a separate-project recovery drill has succeeded.
- Do not add a database password, service-role key, OAuth token, or Restic password to repository files.
- GitHub Actions scheduled runs may start late. A schedule is not a punctual midnight guarantee.
- The workflow intentionally makes no database/schema/policy/trigger changes and does not touch the website HTML.

## First run
Do not manually run until all secrets are configured and a test backup has been reviewed. Then use Actions → HEWAD COIN Nightly Backup → Run workflow.
