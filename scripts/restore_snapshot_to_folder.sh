#!/usr/bin/env bash
set -euo pipefail
echo "This helper intentionally does not restore to a database or overwrite production."
echo "Use Restic to restore a snapshot into an isolated folder, then follow RESTORE-NOTES.md."
echo "Example (after configuring RESTIC_REPOSITORY and RESTIC_PASSWORD):"
echo "  restic snapshots"
echo "  restic restore <SNAPSHOT_ID> --target ./recovery-test"
