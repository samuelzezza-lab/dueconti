-- Verify atomic QR revocation and audit for unclaimed QR and claimed sessions.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('55555555-5555-4555-8555-555555555555', 'Studio QR Revoca');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES
  ('55555555-5555-4555-8555-555555555555', 'qr-owner', 'owner', 'active'),
  ('55555555-5555-4555-8555-555555555555', 'qr-assistant', 'assistant', 'active'),
  ('55555555-5555-4555-8555-555555555555', 'qr-professional', 'professional', 'active');

INSERT INTO medora.documents(
  id, organization_id, uploaded_by, object_key, detected_media_type,
  byte_size, content_sha256, scan_status
) VALUES (
  '55555555-5555-4555-8555-555555555551',
  '55555555-5555-4555-8555-555555555555',
  'qr-owner',
  '55555555-5555-4555-8555-555555555555/55555555-5555-4555-8555-555555555551/document.pdf',
  'application/pdf', 100, repeat('a',64), 'clean'
);

SELECT set_config('medora.user_subject', 'qr-owner', true);

INSERT INTO medora.patient_message_versions(
  id, organization_id, document_id, language, content_object_key,
  content_sha256, approved_by, approved_at, version_number
) VALUES (
  '55555555-5555-4555-8555-555555555552',
  '55555555-5555-4555-8555-555555555555',
  '55555555-5555-4555-8555-555555555551',
  'it',
  '55555555-5555-4555-8555-555555555555/55555555-5555-4555-8555-555555555551/patient-messages/it/v1.txt',
  repeat('b',64), 'qr-owner', now(), 1
);

INSERT INTO medora.qr_shares(
  id, organization_id, document_id, patient_message_version_id, created_by,
  token_sha256, expires_at, max_views, view_count
) VALUES
  ('55555555-5555-4555-8555-555555555553',
   '55555555-5555-4555-8555-555555555555',
   '55555555-5555-4555-8555-555555555551',
   '55555555-5555-4555-8555-555555555552',
   'qr-owner', repeat('c',64), now() + interval '10 minutes', 1, 0),
  ('55555555-5555-4555-8555-555555555554',
   '55555555-5555-4555-8555-555555555555',
   '55555555-5555-4555-8555-555555555551',
   '55555555-5555-4555-8555-555555555552',
   'qr-owner', repeat('d',64), now() + interval '10 minutes', 1, 0),
  ('55555555-5555-4555-8555-555555555556',
   '55555555-5555-4555-8555-555555555555',
   '55555555-5555-4555-8555-555555555551',
   '55555555-5555-4555-8555-555555555552',
   'qr-professional', repeat('1',64), now() + interval '10 minutes', 1, 0);

UPDATE medora.qr_shares
SET consumed_at = now(),
    patient_acknowledged_at = now(),
    consumed_language = 'it',
    patient_recipient_confirmed_at = now(),
    patient_privacy_notice_acknowledged_at = now(),
    patient_privacy_notice_version = repeat('f',64),
    revoked_at = now(),
    view_count = 1,
    patient_session_token_sha256 = repeat('e',64),
    patient_session_expires_at = now() + interval '30 minutes'
WHERE id = '55555555-5555-4555-8555-555555555554';

DO $qr_revoke_tests$
DECLARE
  changed boolean;
  had_session boolean;
  audit_count integer;
  v_qr_revoked_at timestamptz;
  v_session_revoked_at timestamptz;
BEGIN
  SELECT revoked, had_patient_session INTO changed, had_session
  FROM medora.revoke_patient_qr_share(
    '55555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555553',
    'qr-owner'
  );
  IF changed IS DISTINCT FROM true OR had_session IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Unclaimed QR revocation did not report the expected state';
  END IF;

  SELECT share.revoked_at INTO v_qr_revoked_at FROM medora.qr_shares AS share
  WHERE id = '55555555-5555-4555-8555-555555555553';
  IF v_qr_revoked_at IS NULL THEN
    RAISE EXCEPTION 'Unclaimed QR was not revoked';
  END IF;

  SELECT revoked, had_patient_session INTO changed, had_session
  FROM medora.revoke_patient_qr_share(
    '55555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555554',
    'qr-owner'
  );
  IF changed IS DISTINCT FROM true OR had_session IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Claimed patient session revocation did not report the expected state';
  END IF;

  SELECT share.patient_session_revoked_at INTO v_session_revoked_at FROM medora.qr_shares AS share
  WHERE id = '55555555-5555-4555-8555-555555555554';
  IF v_session_revoked_at IS NULL THEN
    RAISE EXCEPTION 'Claimed patient session was not revoked';
  END IF;

  BEGIN
    PERFORM * FROM medora.revoke_patient_qr_share(
      '55555555-5555-4555-8555-555555555555',
      '55555555-5555-4555-8555-555555555553',
      'qr-professional'
    );
    RAISE EXCEPTION 'A professional revoked a QR created by another professional';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  SELECT revoked INTO changed
  FROM medora.revoke_patient_qr_share(
    '55555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555556',
    'qr-professional'
  );
  IF changed IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'A professional could not revoke their own QR';
  END IF;

  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = '55555555-5555-4555-8555-555555555555'
    AND action = 'patient_qr_revoked';
  IF audit_count <> 3 THEN
    RAISE EXCEPTION 'Each successful QR revocation must have one audit event';
  END IF;

  SELECT revoked INTO changed
  FROM medora.revoke_patient_qr_share(
    '55555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555554',
    'qr-owner'
  );
  IF changed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Repeated revocation must be idempotent';
  END IF;

  SELECT revoked INTO changed
  FROM medora.revoke_patient_qr_share(
    '55555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555599',
    'qr-owner'
  );
  IF changed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Missing QR share must return revoked=false';
  END IF;
  SELECT count(*) INTO audit_count
  FROM medora.audit_events
  WHERE organization_id = '55555555-5555-4555-8555-555555555555'
    AND action = 'patient_qr_revoked';
  IF audit_count <> 3 THEN
    RAISE EXCEPTION 'Missing QR share must not create an audit event';
  END IF;

  BEGIN
    PERFORM * FROM medora.revoke_patient_qr_share(
      '55555555-5555-4555-8555-555555555555',
      '55555555-5555-4555-8555-555555555553',
      'qr-assistant'
    );
    RAISE EXCEPTION 'Assistant without qr:create permission revoked a QR';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$qr_revoke_tests$;

ROLLBACK;
