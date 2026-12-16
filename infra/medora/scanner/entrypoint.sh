#!/bin/sh
set -eu

if [ -z "${MEDORA_SCANNER_TOKEN:-}" ] || [ "${#MEDORA_SCANNER_TOKEN}" -lt 32 ]; then
  echo "MEDORA_SCANNER_TOKEN must contain at least 32 characters" >&2
  exit 1
fi

mkdir -p /run/clamav /var/lib/clamav
chown -R clamav:clamav /run/clamav /var/lib/clamav

# The daemon must not start until the initial signature database is present.
freshclam --user=clamav
exec supervisord -n -c /etc/supervisor/conf.d/sanita360.conf
