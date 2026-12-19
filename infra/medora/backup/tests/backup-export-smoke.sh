#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/../../../.." && pwd)"
backup_script="$repo_root/infra/medora/backup/create-encrypted-backup.sh"
restore_script="$repo_root/infra/medora/backup/restore-encrypted-backup.sh"
temporary_root="$(mktemp -d "${TMPDIR:-/tmp}/sanita360-backup-test.XXXXXX")"
trap 'rm -rf "$temporary_root"' EXIT

fake_bin="$temporary_root/bin"
backup_dir="$temporary_root/output"
secure_tmpfs="$temporary_root/secure-tmpfs"
mkdir -p "$fake_bin" "$backup_dir" "$secure_tmpfs"
real_node="$(command -v node)"
export REAL_NODE="$real_node"
export PATH="$fake_bin:$PATH"

cat > "$fake_bin/supabase" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
[[ "${1:-}" == "db" && "${2:-}" == "dump" ]] || exit 20
shift 2
database_url=""
output_file=""
while (($#)); do
  case "$1" in
    --db-url) database_url="$2"; shift 2 ;;
    -f) output_file="$2"; shift 2 ;;
    --role-only|--use-copy|--data-only) shift ;;
    -x) shift 2 ;;
    *) printf 'Unexpected Supabase CLI argument: %s\n' "$1" >&2; exit 21 ;;
  esac
done
[[ "$database_url" == "$SUPABASE_DB_URL" && -n "$output_file" ]] || exit 22
printf 'SELECT 1;\n' > "$output_file"
printf '%s\n' "$output_file" >> "$FAKE_SUPABASE_LOG"
STUB

cat > "$fake_bin/node" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
if [[ "${1:-}" == "-e" ]]; then
  exec "$REAL_NODE" "$@"
fi
if [[ "${1:-}" == *"/export-storage.mjs" ]]; then
  mkdir -p "$STORAGE_BACKUP_DIR"
  source_ref="$("$REAL_NODE" -e 'const u=new URL(process.env.SUPABASE_URL); process.stdout.write(u.hostname.split(".")[0])')"
  printf '{"projectRef":"%s","objectCount":0,"totalBytes":0,"buckets":[],"objects":[]}\n' "$source_ref" > "$STORAGE_BACKUP_DIR/storage-manifest.json"
  exit 0
fi
if [[ "${1:-}" == *"/restore-storage.mjs" ]]; then
  [[ -s "$STORAGE_BACKUP_DIR/storage-manifest.json" && "$RESTORE_CONFIRM" == "YES" ]]
  printf 'storage-restored:%s\n' "$EXPECTED_SOURCE_PROJECT_REF" >> "$FAKE_RESTORE_LOG"
  exit 0
fi
if [[ "${1:-}" == *"/reconcile-deletion-ledger.mjs" ]]; then
  [[ "$RESTORE_CONFIRM" == "RECONCILE_DELETIONS_TO_${SUPABASE_URL#https://}"* ]] || [[ "$RESTORE_CONFIRM" == "RECONCILE_DELETIONS_TO_${SUPABASE_DB_PROJECT_REF}" ]]
  printf 'ledger-reconciled:%s\n' "$EXPECTED_SOURCE_PROJECT_REF" >> "$FAKE_RESTORE_LOG"
  exit 0
fi
printf 'Unexpected Node invocation in backup smoke test.\n' >&2
exit 23
STUB

cat > "$fake_bin/age" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
if [[ "${1:-}" == "--decrypt" ]]; then
  identity=""
  output=""
  archive=""
  while (($#)); do
    case "$1" in
      --decrypt) shift ;;
      --identity) identity="$2"; shift 2 ;;
      --output) output="$2"; shift 2 ;;
      *) archive="$1"; shift ;;
    esac
  done
  [[ -s "$identity" && -s "$archive" && -n "$output" ]] || exit 32
  cp "$archive" "$output"
  exit 0
fi
recipient=""
output=""
while (($#)); do
  case "$1" in
    -r) recipient="$2"; shift 2 ;;
    -o) output="$2"; shift 2 ;;
    *) printf 'Unexpected age argument: %s\n' "$1" >&2; exit 30 ;;
  esac
done
[[ "$recipient" == "$AGE_RECIPIENT" && -n "$output" ]] || exit 31
cat > "$output"
STUB

cat > "$fake_bin/findmnt" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
[[ "$*" == *"--target"* ]] || exit 40
printf '%s\n' "${FAKE_FINDMNT_RESULT:-tmpfs rw,noswap,nodev,nosuid,noexec}"
STUB

cat > "$fake_bin/psql" <<'STUB'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$FAKE_PSQL_LOG"
exit 0
STUB

chmod 700 "$fake_bin/"*
export SUPABASE_DB_PROJECT_REF="abcdefghijklmnopqrst"
export SUPABASE_URL="https://${SUPABASE_DB_PROJECT_REF}.supabase.co"
export SUPABASE_DB_URL="postgresql://postgres.${SUPABASE_DB_PROJECT_REF}:synthetic-password@db.${SUPABASE_DB_PROJECT_REF}.supabase.co:5432/postgres"
export SUPABASE_SERVICE_ROLE_KEY="synthetic-service-role-key"
export AGE_RECIPIENT="age1synthetic-recipient"
export BACKUP_DIR="$backup_dir"
export SANITA360_SECURE_TMPDIR="$secure_tmpfs"
export FAKE_SUPABASE_LOG="$temporary_root/supabase.log"
export FAKE_PSQL_LOG="$temporary_root/psql.log"
: > "$FAKE_SUPABASE_LOG"
: > "$FAKE_PSQL_LOG"

if env -u BACKUP_QUIESCED bash "$backup_script" > "$temporary_root/missing-quiescence.log" 2>&1; then
  printf 'Backup unexpectedly ran without write-quiescence confirmation.\n' >&2
  exit 1
fi
grep -F "Missing required environment variable: BACKUP_QUIESCED" "$temporary_root/missing-quiescence.log" >/dev/null

export BACKUP_QUIESCED="YES"
export FAKE_FINDMNT_RESULT="ext4 rw,relatime"
if bash "$backup_script" > "$temporary_root/unsafe-tmpfs.log" 2>&1; then
  printf 'Backup unexpectedly accepted a persistent filesystem for plaintext staging.\\n' >&2
  exit 1
fi
grep -F "requires tmpfs mounted with the noswap option" "$temporary_root/unsafe-tmpfs.log" >/dev/null
[[ ! -s "$FAKE_SUPABASE_LOG" ]]

export FAKE_FINDMNT_RESULT="tmpfs rw,noswap,nodev,nosuid,noexec"
BACKUP_QUIESCED="YES" bash "$backup_script"

shopt -s nullglob
archives=("$backup_dir"/sanita360-*.tar.gz.age)
[[ "${#archives[@]}" -eq 1 && -s "${archives[0]}" && -s "${archives[0]}.sha256" ]]
sha256sum --check "${archives[0]}.sha256" >/dev/null
[[ "$(stat -c '%a' "$backup_dir")" == "700" ]]
[[ "$(stat -c '%a' "${archives[0]}")" == "600" ]]
[[ "$(stat -c '%a' "${archives[0]}.sha256")" == "600" ]]
[[ "$(wc -l < "$FAKE_SUPABASE_LOG")" -eq 3 ]]
[[ "$(find "$backup_dir" -maxdepth 1 -type f | wc -l)" -eq 2 ]]

# A generic YES must never authorize a restore into a destination project.
target_ref="zyxwvutsrqponmlkjihg"
export SUPABASE_DB_PROJECT_REF="$target_ref"
export SUPABASE_URL="https://${target_ref}.supabase.co"
export SUPABASE_DB_URL="postgresql://postgres.${target_ref}:synthetic-password@db.${target_ref}.supabase.co:5432/postgres"
export BACKUP_ARCHIVE="$temporary_root/not-created.age"
export AGE_IDENTITY_FILE="$temporary_root/synthetic-age-identity"
export RESTORE_TARGET_ENV="isolated"
export SOURCE_LEDGER_SUPABASE_URL="https://abcdefghijklmnopqrst.supabase.co"
export SOURCE_LEDGER_SERVICE_ROLE_KEY="synthetic-source-service-key"
export RESTORE_CONFIRM="YES"

if bash "$restore_script" > "$temporary_root/restore-guard.log" 2>&1; then
  printf 'Restore unexpectedly accepted a generic YES confirmation.\n' >&2
  exit 1
fi
grep -F "Set RESTORE_CONFIRM=RESTORE_TO_" "$temporary_root/restore-guard.log" >/dev/null
[[ ! -s "$FAKE_PSQL_LOG" ]]

# Exercise the complete restore orchestration with a synthetic archive and isolated stubs.
fixture="$temporary_root/fixture"
mkdir -p "$fixture/storage"
printf 'SELECT 1;\n' > "$fixture/roles.sql"
printf 'CREATE SCHEMA IF NOT EXISTS public;\n' > "$fixture/schema.sql"
printf 'SELECT 1;\n' > "$fixture/data.sql"
printf '{"product":"Sanità360","projectRef":"abcdefghijklmnopqrst","databaseDumps":["roles.sql","schema.sql","data.sql"],"storageManifest":"storage/storage-manifest.json"}\n' > "$fixture/backup-manifest.json"
printf '{"projectRef":"abcdefghijklmnopqrst","objectCount":0,"totalBytes":0,"buckets":[],"objects":[]}\n' > "$fixture/storage/storage-manifest.json"
tar -czf "$temporary_root/synthetic-backup.tar.gz" -C "$fixture" .
cp "$temporary_root/synthetic-backup.tar.gz" "$temporary_root/synthetic-backup.tar.gz.age"
sha256sum "$temporary_root/synthetic-backup.tar.gz.age" > "$temporary_root/synthetic-backup.tar.gz.age.sha256"
printf 'synthetic identity\n' > "$temporary_root/synthetic-age-identity"
export BACKUP_ARCHIVE="$temporary_root/synthetic-backup.tar.gz.age"
export AGE_IDENTITY_FILE="$temporary_root/synthetic-age-identity"
export RESTORE_TARGET_ENV="isolated"
export RESTORE_CONFIRM="RESTORE_TO_${target_ref}"
export SUPABASE_DB_PROJECT_REF="$target_ref"
export SUPABASE_URL="https://${target_ref}.supabase.co"
export SUPABASE_DB_URL="postgresql://postgres.${target_ref}:synthetic-password@db.${target_ref}.supabase.co:5432/postgres"
export SOURCE_LEDGER_SUPABASE_URL="https://abcdefghijklmnopqrst.supabase.co"
export SOURCE_LEDGER_SERVICE_ROLE_KEY="synthetic-source-service-key"
export FAKE_RESTORE_LOG="$temporary_root/restore.log"
: > "$FAKE_RESTORE_LOG"
STORAGE_BACKUP_DIR="$temporary_root/restore-storage" bash "$restore_script"
grep -F "storage-restored:abcdefghijklmnopqrst" "$FAKE_RESTORE_LOG" >/dev/null
grep -F "ledger-reconciled:abcdefghijklmnopqrst" "$FAKE_RESTORE_LOG" >/dev/null
grep -F "restore-target-empty.sql" "$FAKE_PSQL_LOG" >/dev/null
grep -F "schema.sql" "$FAKE_PSQL_LOG" >/dev/null
grep -F "data.sql" "$FAKE_PSQL_LOG" >/dev/null
grep -F "20261218160000_sanita360_deletion_ledger.sql" "$FAKE_PSQL_LOG" >/dev/null

printf 'Sanità360 synthetic backup + full restore orchestration smoke tests passed.\n'
