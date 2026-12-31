#!/usr/bin/env python3
"""Resolve a safe PostgreSQL connection URI without printing credentials."""
import os
import sys
from urllib.parse import quote, urlsplit, urlunsplit, parse_qsl, urlencode

PROJECT_REF = "qjclffmzkqfgqbbawhaz"
POOLER_HOST = os.environ.get(
    "SUPABASE_DB_POOLER_HOST",
    "aws-1-ap-southeast-2.pooler.supabase.com",
).strip()

def fail(message):
    print(f"::error::{message}", file=sys.stderr)
    raise SystemExit(1)

password = os.environ.get("SUPABASE_DB_PASSWORD", "")
raw_url = os.environ.get("SUPABASE_DB_URL", "").strip()

# Prefer the raw database password when supplied. This avoids malformed or
# partially copied connection strings and percent-encodes reserved characters.
if password:
    if not POOLER_HOST or any(c.isspace() for c in POOLER_HOST):
        fail("SUPABASE_DB_POOLER_HOST is invalid.")
    user = f"postgres.{PROJECT_REF}"
    url = (
        f"postgresql://{quote(user, safe='')}:{quote(password, safe='')}"
        f"@{POOLER_HOST}:5432/postgres?sslmode=require"
    )
    print(url)
    raise SystemExit(0)

if not raw_url:
    fail("Set SUPABASE_DB_PASSWORD (recommended) or SUPABASE_DB_URL in GitHub Actions Secrets.")

try:
    parts = urlsplit(raw_url)
    if parts.scheme not in ("postgres", "postgresql"):
        raise ValueError("unsupported URI scheme")
    if not parts.hostname or parts.hostname.lower() in ("hidden", "localhost", "example.com"):
        raise ValueError("missing or placeholder database host")
    if not parts.username or not parts.password:
        raise ValueError("missing database username or password")
    if "[YOUR-PASSWORD]" in raw_url or "[PROJECT-REF]" in raw_url:
        raise ValueError("connection URI still contains a placeholder")
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    query.setdefault("sslmode", "require")
    normalized = urlunsplit((
        parts.scheme,
        parts.netloc,
        parts.path or "/postgres",
        urlencode(query),
        parts.fragment,
    ))
except Exception as exc:
    fail(
        "SUPABASE_DB_URL is not a valid PostgreSQL URI. Add the raw database "
        "password as SUPABASE_DB_PASSWORD in GitHub Actions Secrets; do not "
        f"paste it into chat. Validation detail: {exc}"
    )

print(normalized)
