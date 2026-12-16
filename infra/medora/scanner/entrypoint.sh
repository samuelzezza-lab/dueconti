#!/bin/sh
set -eu

if [ -z "${MEDORA_SCANNER_TOKEN:-}" ] || [ "${#MEDORA_SCANNER_TOKEN}" -lt 32 ]; then
  echo "MEDORA_SCANNER_TOKEN must contain at least 32 characters" >&2
  exit 1
fi

mkdir -p /run/clamav /var/lib/clamav
chown -R clamav:clamav /run/clamav /var/lib/clamav

freshclam --user=clamav
freshclam --daemon --foreground --user=clamav &
FRESHCLAM_PID=$!
clamd --foreground &
CLAMD_PID=$!

cleanup() {
  kill "$CLAMD_PID" "$FRESHCLAM_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

attempt=0
until [ -S /run/clamav/clamd.ctl ]; do
  attempt=$((attempt + 1))
  if [ "$attempt" -gt 120 ]; then
    echo "ClamAV daemon did not become ready" >&2
    exit 1
  fi
  sleep 2
done

exec setpriv --reuid=scanner --regid=clamav --init-groups node ./server.mjs
