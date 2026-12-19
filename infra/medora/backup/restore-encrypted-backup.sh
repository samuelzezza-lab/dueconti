#!/usr/bin/env bash
set -euo pipefail
umask 077
required=(BACKUP_ARCHIVE AGE_IDENTITY_FILE SUPABASE_DB_URL SUPABASE_DB_PROJECT_REF SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY SOURCE_LEDGER_SUPABASE_URL SOURCE_LEDGER_SERVICE_ROLE_KEY RESTORE_CONFIRM RESTORE_TARGET_ENV SANITA360_SECURE_TMPDIR)
for name in "${required[@]}"; do
  if [[ -z "${!name:-}" ]]; then
    printf 'Missing required environment variable: %s\n' "$name" >&2
    exit 2
  fi
done
if [[ "$RESTORE_TARGET_ENV" != "isolated" ]]; then
  printf 'Restore is allowed only when RESTORE_TARGET_ENV=isolated.\n' >&2
  exit 2
fi
for command_name in age tar sha256sum awk psql node findmnt; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    printf 'Required command not found: %s\n' "$command_name" >&2
    exit 2
  fi
done
target_url="$(node -e 'const u=new URL(process.env.SUPABASE_URL); if (u.protocol !== "https:" && !["localhost","127.0.0.1"].includes(u.hostname)) process.exit(2); process.stdout.write(u.hostname.split(".")[0])')"
if [[ ! "$target_url" =~ ^[a-z0-9]{20}$ && "$target_url" != "localhost" && "$target_url" != "127.0.0.1" ]]; then
  printf 'Invalid destination Supabase project reference.\n' >&2
  exit 2
fi
if [[ "$target_url" != "$SUPABASE_DB_PROJECT_REF" ]]; then
  printf 'SUPABASE_URL and SUPABASE_DB_PROJECT_REF do not identify the same destination project.\n' >&2
  exit 2
fi
if [[ "$RESTORE_CONFIRM" != "RESTORE_TO_${target_url}" ]]; then
  printf 'Set RESTORE_CONFIRM=RESTORE_TO_<destination-project-ref> after verifying the isolated target.\n' >&2
  exit 2
fi
database_project="$(node -e 'const db=new URL(process.env.SUPABASE_DB_URL); if (!["postgres:","postgresql:"].includes(db.protocol)) process.exit(2); const direct=db.hostname.match(/^db\.([a-z0-9]{20})\.supabase\.co$/); const pooler=decodeURIComponent(db.username).match(/^postgres\.([a-z0-9]{20})$/); const ref=direct?.[1] ?? pooler?.[1]; if (!ref) process.exit(3); process.stdout.write(ref)')"
if [[ "$database_project" != "${target_url}" ]]; then
  printf 'Database connection string does not match the declared destination project reference.\n' >&2
  exit 2
fi

# Do not overwrite any user-owned database or Auth identity data on the destination.
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$(dirname "$0")/restore-target-empty.sql"
if [[ -f "${BACKUP_ARCHIVE}.sha256" ]]; then
  expected="$(awk 'NR==1 {print $1}' "${BACKUP_ARCHIVE}.sha256")"
  actual="$(sha256sum "$BACKUP_ARCHIVE" | awk '{print $1}')"
  if [[ ! "$expected" =~ ^[a-f0-9]{64}$ || "$expected" != "$actual" ]]; then
    printf 'Encrypted backup checksum verification failed.\n' >&2
    exit 2
  fi
else
  printf 'Backup checksum sidecar is missing.\n' >&2
  exit 2
fi
if [[ ! -d "$SANITA360_SECURE_TMPDIR" ]]; then
  printf 'SANITA360_SECURE_TMPDIR must be an existing dedicated tmpfs mount.\\n' >&2
  exit 2
fi
read -r temporary_fs temporary_options < <(findmnt --noheadings --output FSTYPE,OPTIONS --target "$SANITA360_SECURE_TMPDIR")
if [[ "$temporary_fs" != "tmpfs" || ",$temporary_options," != *",noswap,"* ]]; then
  printf 'Plaintext restore staging requires tmpfs mounted with the noswap option.\\n' >&2
  exit 2
fi
temporary_root="$(mktemp -d "$SANITA360_SECURE_TMPDIR/sanita360-restore.XXXXXX")"
trap 'rm -rf "$temporary_root"' EXIT
age --decrypt --identity "$AGE_IDENTITY_FILE" --output "$temporary_root/backup.tar.gz" "$BACKUP_ARCHIVE"
while IFS= read -r entry; do
  case "$entry" in
    /*|../*|*/../*|*/..) printf 'Unsafe path in backup archive.\n' >&2; exit 2 ;;
  esac
done < <(tar -tzf "$temporary_root/backup.tar.gz")
if ! tar -tvzf "$temporary_root/backup.tar.gz" | awk '$1 !~ /^[-d]/ { bad=1 } END { exit bad }'; then
  printf 'Backup archive contains a link or unsupported filesystem entry.\n' >&2
  exit 2
fi
if ! tar -tvzf "$temporary_root/backup.tar.gz" | awk '$1 ~ /^-/ { total += $3; if (total > 6442450944) exit 1 } END { if (total > 6442450944) exit 1 }'; then
  printf 'Expanded backup archive exceeds the 6 GiB safety limit.\n' >&2
  exit 2
fi
mkdir "$temporary_root/unpacked"
tar --no-same-owner --no-same-permissions -xzf "$temporary_root/backup.tar.gz" -C "$temporary_root/unpacked"
manifest="$temporary_root/unpacked/backup-manifest.json"
if [[ ! -f "$manifest" ]]; then
  printf 'Backup manifest is missing.\n' >&2
  exit 2
fi
source_project="$(node -e 'const m=JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8")); if (!/^[a-z0-9]{20}$/.test(m.projectRef ?? "")) process.exit(2); process.stdout.write(m.projectRef)' "$manifest")"
if [[ "$source_project" == "$target_url" ]]; then
  printf 'Refusing to restore over the source Supabase project.\n' >&2
  exit 2
fi
for dump in roles.sql schema.sql data.sql; do
  if [[ ! -s "$temporary_root/unpacked/$dump" ]]; then
    printf 'Required database dump is missing or empty: %s\n' "$dump" >&2
    exit 2
  fi
done
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -c 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;' -c 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;' -c 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;'
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$temporary_root/unpacked/roles.sql" -f "$temporary_root/unpacked/schema.sql" -f "$temporary_root/unpacked/data.sql"
# Ensure even older backups receive the current deletion-ledger RPC before replay.
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$(dirname "$0")/../../../supabase/migrations/20261218160000_sanita360_deletion_ledger.sql"
STORAGE_BACKUP_DIR="$temporary_root/unpacked/storage" SUPABASE_URL="$SUPABASE_URL" SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY" RESTORE_CONFIRM=YES EXPECTED_SOURCE_PROJECT_REF="$source_project" node "$(dirname "$0")/restore-storage.mjs"
SOURCE_LEDGER_SUPABASE_URL="$SOURCE_LEDGER_SUPABASE_URL" SOURCE_LEDGER_SERVICE_ROLE_KEY="$SOURCE_LEDGER_SERVICE_ROLE_KEY" SUPABASE_URL="$SUPABASE_URL" SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY" RESTORE_CONFIRM="RECONCILE_DELETIONS_TO_${target_url}" EXPECTED_SOURCE_PROJECT_REF="$source_project" node "$(dirname "$0")/reconcile-deletion-ledger.mjs"
printf 'Database, Storage and deletion-ledger reconciliation completed on destination project %s.\n' "$target_url"
printf 'Auth users and password hashes are not included; invite users and require password reset.\n'
