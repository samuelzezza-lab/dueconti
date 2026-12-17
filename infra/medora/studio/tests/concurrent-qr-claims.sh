#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:=127.0.0.1}"
: "${PGPORT:=5432}"
: "${PGUSER:=postgres}"
: "${PGDATABASE:=medora_test}"
: "${PGPASSWORD:=postgres}"
export PGHOST PGPORT PGUSER PGDATABASE PGPASSWORD

psql -X -q -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO medora.organizations (id, display_name)
VALUES ('33333333-3333-4333-8333-333333333333', 'QR race test');
INSERT INTO medora.memberships (organization_id, user_subject, role, status)
VALUES ('33333333-3333-4333-8333-333333333333', 'qr-race-user', 'owner', 'active');
INSERT INTO medora.organization_patient_notices (
  organization_id, version, controller_name, contact, notice_text, updated_by
) VALUES (
  '33333333-3333-4333-8333-333333333333',
  repeat('1', 64), 'Studio QR race', 'privacy@example.invalid',
  repeat('Informativa QR race. ', 8), 'qr-race-user'
);
INSERT INTO medora.documents (
  id, organization_id, uploaded_by, object_key, detected_media_type,
  byte_size, content_sha256, scan_status
) VALUES (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '33333333-3333-4333-8333-333333333333',
  'qr-race-user', 'qr-race/source/document.pdf', 'application/pdf',
  100, repeat('c', 64), 'clean'
);
SELECT set_config('medora.user_subject', 'qr-race-user', false);
INSERT INTO medora.patient_message_versions (
  organization_id, document_id, language, content_object_key,
  content_sha256, approved_by, approved_at, version_number
) VALUES (
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'it', 'qr-race/patient/document-it.pdf', repeat('d', 64),
  'qr-race-user', transaction_timestamp(), 1
);
INSERT INTO medora.qr_shares (
  organization_id, document_id, patient_message_version_id, created_by, token_sha256, expires_at
) VALUES (
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  (SELECT id FROM medora.patient_message_versions WHERE document_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'qr-race-user', repeat('a', 64),
  transaction_timestamp() + interval '15 minutes'
);
SQL

claim() {
  local session_hash="$1"
  psql -X -qAt -v ON_ERROR_STOP=1 -c "
    SET ROLE medora_app;
    SET medora.user_subject = 'qr-race-user';
    SELECT count(*)
    FROM medora.claim_patient_qr(repeat('a', 64), '$session_hash', true, true, repeat('1', 64));
  "
}

claim "$(printf 'b%.0s' {1..64})" > /tmp/medora-qr-claim-a.out &
pid_a=$!
claim "$(printf 'e%.0s' {1..64})" > /tmp/medora-qr-claim-b.out &
pid_b=$!
wait "$pid_a"
wait "$pid_b"

result_a="$(tr -d '[:space:]' < /tmp/medora-qr-claim-a.out)"
result_b="$(tr -d '[:space:]' < /tmp/medora-qr-claim-b.out)"
if [[ ! "$result_a" =~ ^[01]$ || ! "$result_b" =~ ^[01]$ ]]; then
  echo "::error::Risposta inattesa dal claim QR concorrente."
  exit 1
fi

total=$((result_a + result_b))
if [[ "$total" -ne 1 ]]; then
  echo "::error::Il claim QR deve riuscire una sola volta anche con due richieste concorrenti; risultati: $result_a e $result_b."
  exit 1
fi

echo "QR concurrency test passed: exactly one of two simultaneous claims succeeded."
