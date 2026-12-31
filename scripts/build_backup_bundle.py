#!/usr/bin/env python3
"""Build a verified, organized HEWAD COIN full-backup ZIP bundle."""
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys
import zipfile
from datetime import datetime, timezone

repo = pathlib.Path(os.environ.get("GITHUB_WORKSPACE", ".")).resolve()
stage = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "backup-staging").resolve()
project_ref = os.environ.get("SUPABASE_PROJECT_REF", "qjclffmzkqfgqbbawhaz")
stage.mkdir(parents=True, exist_ok=True)

# Copy tracked repository files only. Never include local environment/credential files.
project = stage / "project" / "repository"
project.mkdir(parents=True, exist_ok=True)
tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=repo).decode().split("\0")
excluded_names = {".env", ".env.local", ".env.production", "credentials.json", "service-account.json"}
excluded_suffixes = {".pem", ".key", ".p12", ".pfx"}
for rel in filter(None, tracked):
    src = repo / rel
    if not src.is_file() or src.is_symlink():
        continue
    p = pathlib.PurePosixPath(rel)
    if any(part == ".git" or part == "node_modules" for part in p.parts):
        continue
    if p.name in excluded_names or p.suffix.lower() in excluded_suffixes:
        continue
    # Avoid accidentally archiving common local secret/config files.
    if p.name.startswith(".env.") or "secret" in p.name.lower() or "credential" in p.name.lower():
        continue
    dst = project / pathlib.Path(*p.parts)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)

files = []
for path in sorted(stage.rglob("*")):
    if path.is_file() and path.name != "manifest.json":
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        files.append({"path": path.relative_to(stage).as_posix(),
                      "size_bytes": path.stat().st_size, "sha256": digest})

now = datetime.now(timezone.utc)
manifest = {
    "product": "HEWAD COIN",
    "backup_created_utc": now.isoformat(),
    "backup_created_kabul": now.astimezone(__import__("zoneinfo").ZoneInfo("Asia/Kabul")).isoformat(),
    "supabase_project_ref": project_ref,
    "github_commit": os.environ.get("GITHUB_SHA", "unknown"),
    "contents": ["database/full.dump", "storage/", "project/repository/"],
    "file_count": len(files),
    "files": files,
    "security_note": "Secrets and local .env/credential/private-key files are intentionally excluded."
}
(stage / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

stamp = now.strftime("%Y-%m-%d_%H-%M-%S_UTC")
archive = stage / f"HEWAD-COIN-FULL-BACKUP-{stamp}.zip"
with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for path in sorted(stage.rglob("*")):
        if path.is_file() and path != archive:
            zf.write(path, path.relative_to(stage).as_posix())

# Verify the ZIP central directory and every compressed member before upload.
with zipfile.ZipFile(archive, "r") as zf:
    bad = zf.testzip()
    if bad:
        raise SystemExit(f"ZIP integrity check failed at: {bad}")
    names = set(zf.namelist())
    required = {"database/full.dump", "manifest.json"}
    if not required.issubset(names):
        raise SystemExit("ZIP is incomplete: required database dump or manifest is missing.")
    if not any(n.startswith("project/repository/") for n in names):
        raise SystemExit("ZIP is incomplete: GitHub repository source is missing.")
    if not any(n.startswith("storage/") for n in names):
        raise SystemExit("ZIP is incomplete: Storage export is missing.")
print(f"Verified full backup ZIP: {archive.name} ({archive.stat().st_size} bytes)")
