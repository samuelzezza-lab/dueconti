#!/usr/bin/env bash
set -euo pipefail
umask 077

required=(SUPABASE_DB_URL SUPABASE_DB_PROJECT_REF SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY AGE_RECIPIENT BACKUP_DIR BACKUP_QUIESCED SANITA360_SECURE_TMPDIR)
for name in "${required[@]}"; do
  if [[ -z "${!name:-}" ]]; then
    printf 'Missing required environment variable: %s\n' "$name" >&2
    exit 2
  fi
done
if [[ "$BACKUP_QUIESCED" != "YES" ]]; then
  printf 'Set BACKUP_QUIESCED=YES only after pausing document and agenda writes for a consistent backup.\n' >&2
  exit 2
fi

for command_name in supabase age node tar sha256sum findmnt; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    printf 'Required command not found: %s\n' "$command_name" >&2
    exit 2
  fi
done

project_ref="$(node -e 'const u=new URL(process.env.SUPABASE_URL); if (u.protocol !== "https:") process.exit(2); process.stdout.write(u.hostname.split(".")[0])')"
if [[ ! "$project_ref" =~ ^[a-z0-9]{20}$ || "$project_ref" != "$SUPABASE_DB_PROJECT_REF" ]]; then
  printf 'SUPABASE_URL and SUPABASE_DB_PROJECT_REF do not identify the same source project.\n' >&2
  exit 2
fi
database_project="$(node -e 'const db=new URL(process.env.SUPABASE_DB_URL); if (!["postgres:","postgresql:"].includes(db.protocol)) process.exit(2); const direct=db.hostname.match(/^db\.([a-z0-9]{20})\.supabase\.co$/); const pooler=decodeURIComponent(db.username).match(/^postgres\.([a-z0-9]{20})$/); const ref=direct?.[1] ?? pooler?.[1]; if (!ref) process.exit(3); process.stdout.write(ref)')"
if [[ "$database_project" != "${project_ref}" ]]; then
  printf 'Database connection string does not match the declared source project reference.\n' >&2
  exit 2
fi

if [[ ! -d "$SANITA360_SECURE_TMPDIR" ]]; then
  printf 'SANITA360_SECURE_TMPDIR must be an existing dedicated tmpfs mount.\n' >&2
  exit 2
fi
read -r temporary_fs temporary_options < <(findmnt --noheadings --output FSTYPE,OPTIONS --target "$SANITA360_SECURE_TMPDIR")
if [[ "$temporary_fs" != "tmpfs" || ",$temporary_options," != *",noswap,"* ]]; then
  printf 'Plaintext backup staging requires tmpfs mounted with the noswap option.\n' >&2
  exit 2
fi

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
temporary_root="$(mktemp -d "$SANITA360_SECURE_TMPDIR/sanita360-backup.XXXXXX")"
output_file="$BACKUP_DIR/sanita360-${timestamp}.tar.gz.age"
trap 'rm -rf "$temporary_root"' EXIT

# Keep the plaintext workspace only on the verified tmpfs,noswap mount.
# Supabase CLI excludes managed auth/storage schemas; user accounts must be
# re-provisioned/reset after restore, and Storage objects are exported separately.
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$temporary_root/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$temporary_root/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$temporary_root/data.sql" \
  --use-copy --data-only \
  -x "storage.buckets_vectors" \
  -x "storage.vector_indexes"

STORAGE_BACKUP_DIR="$temporary_root/storage" \
  SUPABASE_URL="$SUPABASE_URL" \
  SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY" \
  node "$(dirname "$0")/export-storage.mjs"

cat > "$temporary_root/backup-manifest.json" <<EOF
{
  "product": "Sanità360",
  "createdAt": "${timestamp}",
  "projectRef": "${project_ref}",
  "gitCommit": "$(git rev-parse HEAD 2>/dev/null || printf 'unknown')",
  "databaseDumps": ["roles.sql", "schema.sql", "data.sql"],
  "storageManifest": "storage/storage-manifest.json",
  "encryption": "age",
  "notes": [
    "Supabase managed auth and storage schemas are excluded from CLI database dumps.",
    "Storage objects are exported separately through the authenticated Storage API.",
    "Auth users and password hashes are not included; plan user re-invitation or password reset.",
    "The resulting archive must be transferred to approved off-site storage and restore-tested."
  ]
}
EOF

tar -czf - -C "$temporary_root" . | age -r "$AGE_RECIPIENT" -o "$output_file"
sha256sum "$output_file" > "${output_file}.sha256"
printf 'Encrypted backup created: %s\n' "$output_file"
printf 'Checksum file: %s.sha256\n' "$output_file"
