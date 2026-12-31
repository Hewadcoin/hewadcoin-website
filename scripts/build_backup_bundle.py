#!/usr/bin/env python3
"""Build a full, integrity-verified HEWAD COIN backup ZIP with Git history."""
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys
import zipfile
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

repo = pathlib.Path(os.environ.get("GITHUB_WORKSPACE", ".")).resolve()
stage = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "backup-staging").resolve()
project_ref = os.environ.get("SUPABASE_PROJECT_REF", "qjclffmzkqfgqbbawhaz")
stage.mkdir(parents=True, exist_ok=True)

project = stage / "project" / "repository"
project.mkdir(parents=True, exist_ok=True)

# Include every tracked repository file at the exact checked-out commit.
tracked = subprocess.check_output(
    ["git", "ls-files", "-z"], cwd=repo
).decode().split("\0")
excluded_names = {
    ".env", ".env.local", ".env.production", ".env.development",
    "credentials.json", "service-account.json",
}
excluded_suffixes = {".pem", ".key", ".p12", ".pfx"}
for rel in filter(None, tracked):
    src = repo / rel
    if not src.is_file() or src.is_symlink():
        continue
    path = pathlib.PurePosixPath(rel)
    if any(part in {".git", "node_modules"} for part in path.parts):
        continue
    if path.name in excluded_names or path.suffix.lower() in excluded_suffixes:
        continue
    if path.name.startswith(".env."):
        continue
    dst = project / pathlib.Path(*path.parts)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)

# Verify every Storage object against the per-object manifest before packaging.
storage_manifest_path = stage / "storage" / "_manifest.json"
if not storage_manifest_path.is_file():
    raise SystemExit("Storage manifest is missing; refusing partial backup.")
storage_manifest = json.loads(storage_manifest_path.read_text(encoding="utf-8"))
if storage_manifest.get("bucket_count") != len(storage_manifest.get("buckets", [])):
    raise SystemExit("Storage bucket count does not match its manifest.")
storage_seen = 0
for bucket in storage_manifest.get("buckets", []):
    bucket_id = bucket.get("id")
    if not bucket_id:
        raise SystemExit("Storage manifest contains a bucket without an id.")
    objects = bucket.get("objects", [])
    if bucket.get("object_count") != len(objects):
        raise SystemExit(f"Storage object count mismatch for bucket {bucket_id}.")
    for obj in objects:
        rel = pathlib.PurePosixPath(obj.get("path", ""))
        if rel.is_absolute() or ".." in rel.parts or not rel.parts:
            raise SystemExit(f"Unsafe path in Storage manifest: {obj.get('path')!r}")
        stored = stage / "storage" / bucket_id / pathlib.Path(*rel.parts)
        if not stored.is_file():
            raise SystemExit(f"Storage object is missing: {bucket_id}/{rel}")
        data = stored.read_bytes()
        if len(data) != obj.get("size_bytes"):
            raise SystemExit(f"Storage object size mismatch: {bucket_id}/{rel}")
        if hashlib.sha256(data).hexdigest() != obj.get("sha256"):
            raise SystemExit(f"Storage object checksum mismatch: {bucket_id}/{rel}")
        storage_seen += 1
if storage_seen != storage_manifest.get("object_count"):
    raise SystemExit("Total Storage object count does not match its manifest.")

# The workflow preserves repository Edge Function source before downloading
# the currently deployed source into supabase/functions.
local_functions = project / "supabase" / "functions"
if not local_functions.is_dir():
    raise SystemExit("Repository Edge Function source copy is missing.")
deployed_functions_source = repo / "supabase" / "functions"
deployed_functions_target = stage / "project" / "deployed-edge-functions"
if not deployed_functions_source.is_dir():
    raise SystemExit("Deployed Edge Function source directory is missing.")
if not any(p.is_file() for p in deployed_functions_source.rglob("*")):
    raise SystemExit("Deployed Edge Function source directory is empty.")
shutil.copytree(deployed_functions_source, deployed_functions_target, dirs_exist_ok=True)

# Preserve the full Git history, branches and tags for exact source recovery.
bundle = stage / "project" / "repository-history.bundle"
subprocess.run(
    ["git", "bundle", "create", str(bundle), "--all"],
    cwd=repo, check=True,
)
subprocess.run(["git", "bundle", "verify", str(bundle)], cwd=repo, check=True)

# Put the recovery notes next to the backup so an operator does not need
# to find separate instructions during an incident.
restore_dir = stage / "restore"
restore_dir.mkdir(parents=True, exist_ok=True)
for name in ("RESTORE-NOTES.md", "README-PASHTO.md"):
    source = repo / name
    if source.is_file():
        shutil.copy2(source, restore_dir / name)

files = []
for path in sorted(stage.rglob("*")):
    if path.is_file() and path.name != "manifest.json":
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        files.append({
            "path": path.relative_to(stage).as_posix(),
            "size_bytes": path.stat().st_size,
            "sha256": digest,
        })

now = datetime.now(timezone.utc)
manifest = {
    "product": "HEWAD COIN",
    "backup_created_utc": now.isoformat(),
    "backup_created_kabul": now.astimezone(ZoneInfo("Asia/Kabul")).isoformat(),
    "supabase_project_ref": project_ref,
    "github_commit": os.environ.get("GITHUB_SHA", "unknown"),
    "github_repository": os.environ.get("GITHUB_REPOSITORY", "Hewadcoin/hewadcoin-website"),
    "git_history_bundle": "project/repository-history.bundle",
    "contents": [
        "database/full.dump",
        "database/capture.json",
        "storage/_manifest.json",
        "storage/",
        "project/repository/",
        "project/repository-history.bundle",
        "project/deployed-edge-functions/",
        "edge-functions/deployed-functions.txt",
        "restore/",
    ],
    "file_count": len(files),
    "files": files,
    "security_note": (
        "Secrets, local .env files, and private-key files are intentionally excluded. "
        "GitHub Actions secret values and Supabase managed dashboard settings cannot "
        "be exported from this workflow; restore requires their separately secured values."
    ),
}
(stage / "manifest.json").write_text(
    json.dumps(manifest, indent=2, ensure_ascii=False),
    encoding="utf-8",
)

stamp = now.strftime("%Y-%m-%d_%H-%M-%S_UTC")
archive = stage / f"HEWAD-COIN-FULL-BACKUP-{stamp}.zip"
with zipfile.ZipFile(
    archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6
) as zf:
    for path in sorted(stage.rglob("*")):
        if path.is_file() and path != archive:
            zf.write(path, path.relative_to(stage).as_posix())

# Verify ZIP CRC, required content and every file's SHA-256 against manifest.
with zipfile.ZipFile(archive, "r") as zf:
    bad = zf.testzip()
    if bad:
        raise SystemExit(f"ZIP integrity check failed at: {bad}")
    names = set(zf.namelist())
    required = {
        "database/full.dump",
        "database/capture.json",
        "storage/_manifest.json",
        "manifest.json",
        "project/repository-history.bundle",
        "edge-functions/deployed-functions.txt",
    }
    if not required.issubset(names):
        raise SystemExit("ZIP is incomplete: one or more required backup components are missing.")
    if not any(n.startswith("project/repository/") for n in names):
        raise SystemExit("ZIP is incomplete: GitHub repository source is missing.")
    if not any(n.startswith("project/deployed-edge-functions/") for n in names):
        raise SystemExit("ZIP is incomplete: deployed Edge Function source is missing.")
    if not any(n.startswith("storage/") for n in names):
        raise SystemExit("ZIP is incomplete: Storage export is missing.")

    stored_manifest = json.loads(zf.read("manifest.json"))
    for entry in stored_manifest["files"]:
        member = entry["path"]
        data = zf.read(member)
        if len(data) != entry["size_bytes"]:
            raise SystemExit(f"ZIP size verification failed: {member}")
        if hashlib.sha256(data).hexdigest() != entry["sha256"]:
            raise SystemExit(f"ZIP SHA-256 verification failed: {member}")

print(
    f"Verified full backup ZIP: {archive.name} "
    f"({archive.stat().st_size} bytes; {len(files)} files hashed; Git history included)"
)
