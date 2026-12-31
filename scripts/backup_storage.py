#!/usr/bin/env python3
"""Download every object from every Supabase Storage bucket to a local backup tree."""
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "backup-staging/storage")

if not BASE or not KEY:
    raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.")

def request(url, data=None):
    req = urllib.request.Request(
        url, data=data,
        headers={"Authorization": f"Bearer {KEY}", "apikey": KEY,
                 "Content-Type": "application/json"},
        method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req, timeout=120) as response:
        return response.read()

def list_page(bucket, prefix, offset):
    body = json.dumps({"prefix": prefix, "limit": 100, "offset": offset,
                       "sortBy": {"column": "name", "order": "asc"}}).encode()
    url = f"{BASE}/storage/v1/object/list/{urllib.parse.quote(bucket, safe='')}"
    return json.loads(request(url, body))

def download(bucket, key, destination):
    encoded = "/".join(urllib.parse.quote(part, safe="") for part in key.split("/"))
    url = f"{BASE}/storage/v1/object/authenticated/{urllib.parse.quote(bucket, safe='')}/{encoded}"
    destination.parent.mkdir(parents=True, exist_ok=True)
    data = request(url)
    destination.write_bytes(data)

def walk(bucket, prefix, seen):
    offset = 0
    while True:
        items = list_page(bucket, prefix, offset)
        if not items:
            break
        for item in items:
            name = item.get("name")
            if not name:
                continue
            key = f"{prefix}/{name}" if prefix else name
            # Storage list represents folders as entries without an object id/metadata.
            if item.get("id") is None and item.get("metadata") is None:
                walk(bucket, key, seen)
            else:
                if key not in seen:
                    safe = pathlib.PurePosixPath(key)
                    if safe.is_absolute() or ".." in safe.parts:
                        raise RuntimeError(f"Unsafe Storage object path: {key}")
                    download(bucket, key, ROOT / bucket / pathlib.Path(*safe.parts))
                    seen.add(key)
        if len(items) < 100:
            break
        offset += len(items)

buckets = json.loads(request(f"{BASE}/storage/v1/bucket"))
if not isinstance(buckets, list):
    raise SystemExit("Unexpected Storage bucket response; refusing partial backup.")
(ROOT / "_manifest.json").parent.mkdir(parents=True, exist_ok=True)
manifest = {"buckets": [], "objects": 0}
for bucket in buckets:
    bucket_id = bucket.get("id") or bucket.get("name")
    if not bucket_id:
        continue
    seen = set()
    walk(bucket_id, "", seen)
    manifest["buckets"].append({"id": bucket_id, "objects": len(seen)})
    manifest["objects"] += len(seen)

(ROOT / "_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
print(f"Storage export complete: {len(manifest['buckets'])} buckets, {manifest['objects']} objects")
