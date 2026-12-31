#!/usr/bin/env python3
"""Export every Supabase Storage bucket, object, metadata, and SHA-256 checksum."""
import hashlib
import json
import os
import pathlib
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

BASE = os.environ.get("SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "backup-staging/storage")

if not BASE or not KEY:
    raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.")

def now_pair():
    now = datetime.now(timezone.utc)
    return {
        "utc": now.isoformat(),
        "kabul": now.astimezone(ZoneInfo("Asia/Kabul")).isoformat(),
    }

def request(url, data=None):
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Authorization": f"Bearer {KEY}",
            "apikey": KEY,
            "Content-Type": "application/json",
        },
        method="POST" if data is not None else "GET",
    )
    with urllib.request.urlopen(req, timeout=180) as response:
        return response.read()

def list_page(bucket, prefix, offset):
    body = json.dumps({
        "prefix": prefix,
        "limit": 100,
        "offset": offset,
        "sortBy": {"column": "name", "order": "asc"},
    }).encode()
    url = f"{BASE}/storage/v1/object/list/{urllib.parse.quote(bucket, safe='')}"
    result = json.loads(request(url, body))
    if not isinstance(result, list):
        raise RuntimeError(f"Unexpected Storage listing response for bucket {bucket}, prefix {prefix!r}")
    return result

def download(bucket, key, destination):
    encoded = "/".join(urllib.parse.quote(part, safe="") for part in key.split("/"))
    url = (
        f"{BASE}/storage/v1/object/authenticated/"
        f"{urllib.parse.quote(bucket, safe='')}/{encoded}"
    )
    destination.parent.mkdir(parents=True, exist_ok=True)
    data = request(url)
    destination.write_bytes(data)
    return hashlib.sha256(data).hexdigest(), len(data)

def walk(bucket, prefix, seen, records):
    offset = 0
    while True:
        items = list_page(bucket, prefix, offset)
        for item in items:
            name = item.get("name")
            if not name:
                continue
            key = f"{prefix}/{name}" if prefix else name
            safe = pathlib.PurePosixPath(key)
            if safe.is_absolute() or ".." in safe.parts:
                raise RuntimeError(f"Unsafe Storage object path: {key}")

            # Folder entries have no object id or file metadata. Recurse without
            # treating them as stored objects.
            if item.get("id") is None and item.get("metadata") is None:
                walk(bucket, key, seen, records)
                continue

            if key in seen:
                continue
            destination = ROOT / bucket / pathlib.Path(*safe.parts)
            digest, size = download(bucket, key, destination)
            seen.add(key)
            records.append({
                "path": key,
                "id": item.get("id"),
                "created_at": item.get("created_at"),
                "updated_at": item.get("updated_at"),
                "last_accessed_at": item.get("last_accessed_at"),
                "user_id": item.get("owner") or item.get("user_id"),
                "metadata": item.get("metadata"),
                "size_bytes": size,
                "sha256": digest,
            })

        if len(items) < 100:
            break
        offset += len(items)

started = now_pair()
ROOT.mkdir(parents=True, exist_ok=True)
buckets = json.loads(request(f"{BASE}/storage/v1/bucket"))
if not isinstance(buckets, list):
    raise SystemExit("Unexpected Storage bucket response; refusing partial backup.")

manifest = {
    "export_started": started,
    "export_completed": None,
    "bucket_count": 0,
    "object_count": 0,
    "buckets": [],
}
for bucket in buckets:
    bucket_id = bucket.get("id") or bucket.get("name")
    if not bucket_id:
        raise RuntimeError("Storage returned a bucket without an id/name; refusing partial backup.")
    seen = set()
    records = []
    walk(bucket_id, "", seen, records)
    manifest["buckets"].append({
        "id": bucket_id,
        "name": bucket.get("name") or bucket_id,
        "settings": bucket,
        "object_count": len(seen),
        "objects": records,
    })
    manifest["object_count"] += len(seen)

manifest["bucket_count"] = len(manifest["buckets"])
manifest["export_completed"] = now_pair()
(ROOT / "_manifest.json").write_text(
    json.dumps(manifest, indent=2, ensure_ascii=False),
    encoding="utf-8",
)
print(
    f"Storage export complete: {manifest['bucket_count']} buckets, "
    f"{manifest['object_count']} objects; per-object SHA-256 recorded."
)
