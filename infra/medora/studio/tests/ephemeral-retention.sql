-- Verify bounded cleanup of expired OAuth state, QR shares and HMAC rate-limit keys.
-- Clinical documents, patient message versions and audit events are not touched.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1', 'Studio retention test');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES ('d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1', 'owner-retention', 'owner', 'active');

INSERT INTO medora.documents(
  id, organization_id, uploaded_by, object_key, detected_media_type,
  byte_size, content_sha256, scan_status
) VALUES (
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2',
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
  'owner-retention',
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1/d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2/file.pdf',
  'application/pdf', 100, repeat('a', 64), 'clean'
);

SELECT * FROM medora.create_patient_message_version(
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2',
  'it',
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1/d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2/patient-messages/it/retention-test.txt',
  repeat('b', 64),
  'owner-retention'
);

WITH approved_version AS (
  SELECT id FROM medora.patient_message_versions
  WHERE organization_id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1'::uuid
    AND document_id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2'::uuid
    AND language = 'it'
    AND version_number = 1
)
INSERT INTO medora.qr_shares(
  id, organization_id, document_id, patient_message_version_id, created_by,
  token_sha256, expires_at, max_views, view_count
)
SELECT
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d4'::uuid,
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1'::uuid,
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2'::uuid,
  approved_version.id,
  'owner-retention', repeat('c', 64), now() + interval '10 minutes', 1, 0
FROM approved_version
UNION ALL
SELECT
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d5'::uuid,
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1'::uuid,
  'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2'::uuid,
  approved_version.id,
  'owner-retention', repeat('d', 64), now() + interval '10 minutes', 1, 0
FROM approved_version;

UPDATE medora.qr_shares
SET expires_at = now() - interval '31 days'
WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d4';

UPDATE medora.qr_shares
SET expires_at = now() - interval '1 day'
WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d5';

INSERT INTO medora.calendar_oauth_states(
  state_hash, organization_id, professional_subject, initiated_by,
  provider, expires_at, created_at
) VALUES
  (repeat('1', 64), 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
   'professional-retention', 'owner-retention', 'google',
   now() - interval '2 days', now() - interval '2 days'),
  (repeat('2', 64), 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
   'professional-retention', 'owner-retention', 'microsoft',
   now() - interval '2 hours', now() - interval '2 hours');

INSERT INTO medora.request_rate_limits(
  scope, key_sha256, window_started_at, request_count, updated_at
) VALUES
  ('professional_document_read', repeat('a', 64), now() - interval '72 hours', 1, now() - interval '72 hours'),
  ('professional_document_read', repeat('b', 64), now() - interval '24 hours', 1, now() - interval '24 hours');

DO $ephemeral_cleanup$
DECLARE
  deleted_states bigint;
  deleted_shares bigint;
  remaining_states integer;
BEGIN
  SELECT deleted_oauth_states, deleted_qr_shares
    INTO deleted_states, deleted_shares
  FROM medora.cleanup_expired_ephemeral_data();

  IF deleted_states <> 1 OR deleted_shares <> 1 THEN
    RAISE EXCEPTION 'Unexpected cleanup counts: OAuth %, QR %', deleted_states, deleted_shares;
  END IF;

  SELECT count(*) INTO remaining_states
  FROM medora.calendar_oauth_states
  WHERE organization_id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1';

  IF remaining_states <> 1 THEN
    RAISE EXCEPTION 'Cleanup must retain recently expired OAuth state for the grace period';
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.qr_shares
    WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d4'
  ) THEN
    RAISE EXCEPTION 'QR shares expired for more than 30 days must be purged';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.qr_shares
    WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d5'
  ) THEN
    RAISE EXCEPTION 'Recently expired QR shares must remain during the 30-day grace period';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.documents
    WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2'
  ) OR NOT EXISTS (
    SELECT 1 FROM medora.patient_message_versions
    WHERE organization_id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1'
      AND document_id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d2'
      AND language = 'it' AND version_number = 1
  ) THEN
    RAISE EXCEPTION 'Ephemeral cleanup must not delete clinical document or approved patient-message data';
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.request_rate_limits
    WHERE scope = 'professional_document_read' AND key_sha256 = repeat('a', 64)
  ) THEN
    RAISE EXCEPTION 'Rate-limit HMAC keys older than 48 hours must be purged';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.request_rate_limits
    WHERE scope = 'professional_document_read' AND key_sha256 = repeat('b', 64)
  ) THEN
    RAISE EXCEPTION 'Rate-limit HMAC keys younger than 48 hours must remain';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.organizations
    WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1'
  ) THEN
    RAISE EXCEPTION 'Cleanup must not delete organization data';
  END IF;
END
$ephemeral_cleanup$;

ROLLBACK;
