-- PostgreSQL integration test for Medora Studio migrations 0001–0010.
-- Run only against the disposable CI database after applying every migration.
-- The API uses the Supabase service_role only after validating the user JWT.
-- Ensure the updated function signature retained its narrow server-side grant.
DO $service_role_grants$
BEGIN
  IF NOT has_function_privilege(
    'service_role',
    'medora.claim_patient_qr(text,text,boolean,boolean,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'service_role cannot execute the current patient QR claim RPC';
  END IF;
  IF NOT has_function_privilege(
    'service_role',
    'medora.read_patient_qr_message(text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'service_role cannot execute the patient QR message read RPC';
  END IF;
  IF NOT has_table_privilege('service_role', 'medora.patient_message_versions', 'SELECT') THEN
    RAISE EXCEPTION 'service_role cannot read the approved patient message version';
  END IF;
  IF NOT has_table_privilege('service_role', 'medora.qr_shares', 'SELECT') OR
     NOT has_table_privilege('service_role', 'medora.qr_shares', 'INSERT') THEN
    RAISE EXCEPTION 'service_role cannot create or inspect QR shares';
  END IF;
  IF NOT has_column_privilege('service_role', 'medora.qr_shares', 'revoked_at', 'UPDATE') OR
     NOT has_column_privilege('service_role', 'medora.qr_shares', 'patient_session_revoked_at', 'UPDATE') THEN
    RAISE EXCEPTION 'service_role cannot revoke QR shares or patient sessions';
  END IF;
  IF NOT has_table_privilege('service_role', 'medora.audit_events', 'INSERT') OR
     NOT has_sequence_privilege('service_role', 'medora.audit_events_id_seq', 'USAGE') THEN
    RAISE EXCEPTION 'service_role cannot write QR audit events';
  END IF;
END
$service_role_grants$;

INSERT INTO medora.organizations (id, display_name) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Studio A'),
  ('22222222-2222-4222-8222-222222222222', 'Studio B');

INSERT INTO medora.memberships (organization_id, user_subject, role, status) VALUES
  ('11111111-1111-4111-8111-111111111111', 'user-a', 'owner', 'active'),
  ('22222222-2222-4222-8222-222222222222', 'user-b', 'owner', 'active');

INSERT INTO medora.documents (
  id, organization_id, uploaded_by, object_key, detected_media_type,
  byte_size, content_sha256, scan_status
) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   '11111111-1111-4111-8111-111111111111', 'user-a',
   'studio-a/source/document-a.pdf', 'application/pdf', 100,
   repeat('c', 64), 'clean'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
   '22222222-2222-4222-8222-222222222222', 'user-b',
   'studio-b/source/document-b.pdf', 'application/pdf', 100,
   repeat('d', 64), 'clean');

BEGIN;
SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'user-a';

DO $test$
DECLARE
  visible_documents integer;
  visible_organizations integer;
  claim_count integer;
  read_count integer;
  read_object_key text;
BEGIN
  SELECT count(*) INTO visible_documents FROM medora.documents;
  IF visible_documents <> 1 THEN
    RAISE EXCEPTION 'Cross-tenant document isolation failed: expected 1, got %', visible_documents;
  END IF;

  SELECT count(*) INTO visible_organizations FROM medora.organizations;
  IF visible_organizations <> 1 THEN
    RAISE EXCEPTION 'Organization RLS failed: expected 1, got %', visible_organizations;
  END IF;

  BEGIN
    INSERT INTO medora.qr_shares (
      organization_id, document_id, created_by, token_sha256, expires_at
    ) VALUES (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'user-a', repeat('9', 64), transaction_timestamp() - interval '1 second'
    );
    RAISE EXCEPTION 'An expired QR was unexpectedly accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  INSERT INTO medora.patient_message_versions (
    organization_id, document_id, language, content_object_key,
    content_sha256, approved_by, approved_at, version_number
  ) VALUES (
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'it', 'studio-a/patient/document-a/it-v1.pdf',
    repeat('e', 64), 'user-a', transaction_timestamp(), 1
  );

  INSERT INTO medora.patient_message_versions (
    organization_id, document_id, language, content_object_key,
    content_sha256, approved_by, approved_at, version_number
  ) VALUES (
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'it', 'studio-a/patient/document-a/it-v2.pdf',
    repeat('f', 64), 'user-a', transaction_timestamp(), 2
  );

  INSERT INTO medora.qr_shares (
    organization_id, document_id, patient_message_version_id, created_by, token_sha256, expires_at
  ) VALUES (
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM medora.patient_message_versions WHERE document_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND version_number = 2),
    'user-a', repeat('a', 64), transaction_timestamp() + interval '15 minutes'
  );

  SELECT count(*) INTO claim_count
    FROM medora.claim_patient_qr(repeat('a', 64), repeat('b', 64), true, true, 'sanita360-patient-notice-v1');
  IF claim_count <> 1 THEN
    RAISE EXCEPTION 'First QR claim must succeed exactly once; got %', claim_count;
  END IF;

  SELECT count(*) INTO read_count
    FROM medora.read_patient_qr_message(repeat('b', 64));
  IF read_count <> 1 THEN
    RAISE EXCEPTION 'Patient session must read exactly one approved version; got %', read_count;
  END IF;

  SELECT content_object_key INTO read_object_key
    FROM medora.read_patient_qr_message(repeat('b', 64));
  IF read_object_key <> 'studio-a/patient/document-a/it-v2.pdf' THEN
    RAISE EXCEPTION 'QR did not bind to the newest approved translation version: %', read_object_key;
  END IF;

  SELECT count(*) INTO claim_count
    FROM medora.claim_patient_qr(repeat('a', 64), repeat('f', 64), true, true, 'sanita360-patient-notice-v1');
  IF claim_count <> 0 THEN
    RAISE EXCEPTION 'QR replay must fail; got % successful claims', claim_count;
  END IF;

  UPDATE medora.qr_shares
    SET patient_session_revoked_at = transaction_timestamp()
    WHERE token_sha256 = repeat('a', 64);

  SELECT count(*) INTO read_count
    FROM medora.read_patient_qr_message(repeat('b', 64));
  IF read_count <> 0 THEN
    RAISE EXCEPTION 'Revoked patient session must not read content; got % rows', read_count;
  END IF;

  BEGIN
    UPDATE medora.documents
      SET scan_status = 'rejected'
      WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    RAISE EXCEPTION 'Application role unexpectedly updated scanner-owned document state';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    UPDATE medora.memberships
      SET status = 'suspended'
      WHERE organization_id = '11111111-1111-4111-8111-111111111111'
        AND user_subject = 'user-a';
    RAISE EXCEPTION 'Last active owner was unexpectedly removable';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END
$test$;

-- Verify the immutable-version trigger itself using the database owner role.
-- The normal application role has no UPDATE grant, so its update is denied
-- before a trigger could run.
RESET ROLE;
DO $immutable$
BEGIN
  UPDATE medora.patient_message_versions
    SET content_sha256 = repeat('1', 64)
    WHERE document_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      AND version_number = 2;
  RAISE EXCEPTION 'Approved translation version was unexpectedly mutable';
EXCEPTION WHEN check_violation THEN
  NULL;
END
$immutable$;

ROLLBACK;
