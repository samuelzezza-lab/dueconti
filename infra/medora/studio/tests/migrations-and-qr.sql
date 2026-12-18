-- PostgreSQL integration test for Sanità360 migrations 0000–0047.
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
    'medora.list_latest_patient_message_versions(uuid,uuid[])',
    'EXECUTE'
  ) OR has_function_privilege(
    'medora_app',
    'medora.list_latest_patient_message_versions(uuid,uuid[])',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Latest patient message catalogue RPC must remain service-only';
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
  IF NOT has_table_privilege('service_role', 'medora.organization_patient_notices', 'SELECT') OR
     NOT has_table_privilege('service_role', 'medora.organization_patient_notices', 'INSERT') OR
     NOT has_table_privilege('service_role', 'medora.organization_patient_notices', 'UPDATE') THEN
    RAISE EXCEPTION 'service_role cannot manage per-studio patient notices';
  END IF;
  IF NOT has_table_privilege('medora_qr_resolver', 'medora.organization_patient_notices', 'SELECT') THEN
    RAISE EXCEPTION 'QR resolver cannot verify the current studio notice version';
  END IF;
  IF has_function_privilege(
    'anon',
    'medora.save_organization_patient_notice(uuid,text,text,text,text,text)',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'medora.save_organization_patient_notice(uuid,text,text,text,text,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Only the trusted server may save a patient notice';
  END IF;
  IF NOT has_function_privilege(
    'service_role',
    'medora.save_organization_patient_notice(uuid,text,text,text,text,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'service_role cannot save a per-studio patient notice';
  END IF;
  IF NOT has_function_privilege(
    'service_role',
    'medora.create_patient_message_version(uuid,uuid,text,text,text,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'service_role cannot create a clinician-approved patient message version';
  END IF;
  IF has_function_privilege(
    'authenticated',
    'medora.create_patient_message_version(uuid,uuid,text,text,text,text)',
    'EXECUTE'
  ) OR has_function_privilege(
    'anon',
    'medora.create_patient_message_version(uuid,uuid,text,text,text,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Only the trusted server service_role may create approved patient message versions';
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

DO $document_scan_privileges$
BEGIN
  IF NOT has_column_privilege('service_role', 'medora.documents', 'scan_status', 'UPDATE') THEN
    RAISE EXCEPTION 'service_role must be able to advance only the antivirus scan status';
  END IF;
  IF has_column_privilege('service_role', 'medora.documents', 'object_key', 'UPDATE') THEN
    RAISE EXCEPTION 'service_role must not be able to rewrite document object keys';
  END IF;
  IF has_column_privilege('medora_app', 'medora.documents', 'scan_status', 'UPDATE') OR
     has_column_privilege('authenticated', 'medora.documents', 'scan_status', 'UPDATE') OR
     has_column_privilege('anon', 'medora.documents', 'scan_status', 'UPDATE') THEN
    RAISE EXCEPTION 'Only the trusted service_role may update antivirus scan status';
  END IF;
END
$document_scan_privileges$;

INSERT INTO medora.organizations (id, display_name) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Studio A'),
  ('22222222-2222-4222-8222-222222222222', 'Studio B');

INSERT INTO medora.memberships (organization_id, user_subject, role, status) VALUES
  ('11111111-1111-4111-8111-111111111111', 'user-a', 'owner', 'active'),
  ('22222222-2222-4222-8222-222222222222', 'user-b', 'owner', 'active');

INSERT INTO medora.organization_patient_notices (
  organization_id, version, controller_name, contact, notice_text, updated_by
) VALUES
  ('11111111-1111-4111-8111-111111111111', repeat('1', 64), 'Studio A', 'privacy-a@example.invalid', repeat('Informativa Studio A. ', 8), 'user-a'),
  ('22222222-2222-4222-8222-222222222222', repeat('2', 64), 'Studio B', 'privacy-b@example.invalid', repeat('Informativa Studio B. ', 8), 'user-b');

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

  SELECT count(*) INTO visible_organizations FROM medora.organization_patient_notices;
  IF visible_organizations <> 1 THEN
    RAISE EXCEPTION 'Per-studio patient notice RLS failed: expected 1, got %', visible_organizations;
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
    FROM medora.claim_patient_qr(repeat('a', 64), repeat('c', 64), true, true, repeat('2', 64));
  IF claim_count <> 0 THEN
    RAISE EXCEPTION 'A notice version belonging to another studio must not claim this QR';
  END IF;

  SELECT count(*) INTO claim_count
    FROM medora.claim_patient_qr(repeat('a', 64), repeat('b', 64), true, true, repeat('1', 64));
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
    FROM medora.claim_patient_qr(repeat('a', 64), repeat('f', 64), true, true, repeat('1', 64));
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

SET LOCAL ROLE service_role;
DO $approved_patient_version_rpc$
DECLARE
  created_id uuid;
  created_version integer;
  created_at timestamptz;
  audit_count integer;
BEGIN
  SELECT version.id, version.version_number, version.approved_at
    INTO created_id, created_version, created_at
  FROM medora.create_patient_message_version(
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'it',
    '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/patient-messages/it/12345678-1234-4234-8234-123456789012.txt',
    repeat('a', 64),
    'user-a'
  ) AS version;
  IF created_id IS NULL OR created_version <> 3 OR created_at > clock_timestamp() THEN
    RAISE EXCEPTION 'Approved patient message RPC did not create the first immutable version';
  END IF;

  BEGIN
    PERFORM * FROM medora.create_patient_message_version(
      '22222222-2222-4222-8222-222222222222',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'it',
      '22222222-2222-4222-8222-222222222222/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/patient-messages/it/22345678-1234-4234-8234-123456789012.txt',
      repeat('b', 64),
      'user-a'
    );
    RAISE EXCEPTION 'A professional from another studio approved a patient message';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$approved_patient_version_rpc$;

DO $latest_patient_versions_privileges$
BEGIN
  IF NOT has_table_privilege('service_role', 'medora.patient_message_versions', 'SELECT') THEN
    RAISE EXCEPTION 'Service role must read approved patient message versions through the guarded catalogue RPC';
  END IF;
  IF has_table_privilege('authenticated', 'medora.patient_message_versions', 'SELECT') THEN
    RAISE EXCEPTION 'Authenticated users must not directly read approved patient message versions';
  END IF;
END
$latest_patient_versions_privileges$;

DO $latest_patient_versions$
DECLARE
  version_count integer;
  selected_version integer;
  selected_hash text;
BEGIN
  SELECT count(*), max(version.version_number)
    INTO version_count, selected_version
  FROM medora.list_latest_patient_message_versions(
    '11111111-1111-4111-8111-111111111111',
    ARRAY[
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
    ]
  ) AS version;
  SELECT content_sha256 INTO selected_hash
  FROM medora.patient_message_versions
  WHERE id = (
    SELECT version.id
    FROM medora.list_latest_patient_message_versions(
      '11111111-1111-4111-8111-111111111111',
      ARRAY[
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
      ]
    ) AS version
  );
  IF version_count <> 1 OR selected_version <> 3 OR selected_hash <> repeat('a', 64) THEN
    RAISE EXCEPTION 'Latest approved patient message catalogue returned an incomplete or stale result';
  END IF;

  BEGIN
    PERFORM * FROM medora.list_latest_patient_message_versions(
      '11111111-1111-4111-8111-111111111111', ARRAY[]::uuid[]
    );
    RAISE EXCEPTION 'Empty patient message catalogue request was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.list_latest_patient_message_versions(
      '11111111-1111-4111-8111-111111111111', ARRAY[NULL::uuid]
    );
    RAISE EXCEPTION 'Null document ID was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.list_latest_patient_message_versions(
      '11111111-1111-4111-8111-111111111111',
      array_fill('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, ARRAY[101])
    );
    RAISE EXCEPTION 'Oversized document catalogue request was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.list_latest_patient_message_versions(NULL, ARRAY['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid]);
    RAISE EXCEPTION 'Null organization was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL;
  END;
END
$latest_patient_versions$;

RESET ROLE;
DO $approved_patient_version_audit$
DECLARE
  approved_id uuid;
  audit_count integer;
BEGIN
  SELECT version.id INTO approved_id
  FROM medora.patient_message_versions AS version
  WHERE version.organization_id = '11111111-1111-4111-8111-111111111111'
    AND version.document_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    AND version.language = 'it'
    AND version.content_sha256 = repeat('a', 64);
  SELECT count(*) INTO audit_count
  FROM medora.audit_events
  WHERE action = 'patient_message_version_approved'
    AND resource_id = approved_id;
  IF approved_id IS NULL OR audit_count <> 1 THEN
    RAISE EXCEPTION 'Patient message approval must create exactly one audit event';
  END IF;
END
$approved_patient_version_audit$;

ROLLBACK;


-- Browser RPC fixtures need a real Supabase Auth session, not only a subject claim.
INSERT INTO auth.users(id, email, email_confirmed_at) VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'bootstrap@example.invalid', now()),
  ('edededed-eded-4ded-8ded-edededededed', 'cross-tenant@example.invalid', now()),
  ('11111111-1111-4111-8111-111111111111', 'agenda-owner@example.invalid', now()),
  ('22222222-2222-4222-8222-222222222222', 'agenda-professional@example.invalid', now()),
  ('12121212-1212-4121-8121-121212121212', 'agenda-readonly@example.invalid', now());

INSERT INTO auth.sessions(id, user_id, not_after) VALUES
  ('cccccccc-0000-4000-8000-cccccccccccc', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', NULL),
  ('edededed-0000-4000-8000-edededededed', 'edededed-eded-4ded-8ded-edededededed', NULL),
  ('11111111-0000-4000-8000-111111111111', '11111111-1111-4111-8111-111111111111', NULL),
  ('22222222-0000-4000-8000-222222222222', '22222222-2222-4222-8222-222222222222', NULL),
  ('12121212-0000-4000-8000-121212121212', '12121212-1212-4121-8121-121212121212', NULL);

-- Account bootstrap and persistent agenda: run as a Supabase authenticated user.
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","session_id":"cccccccc-0000-4000-8000-cccccccccccc","aal":"aal2"}', true);
  SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);
SELECT * FROM medora.bootstrap_my_studio('Studio di prova');
RESET ROLE;
INSERT INTO medora.memberships (organization_id, user_subject, role, status)
SELECT organization_id, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'professional', 'active'
FROM medora.memberships
WHERE user_subject = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' AND status = 'active';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","session_id":"cccccccc-0000-4000-8000-cccccccccccc","aal":"aal2"}', true);
  SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);
DO $account_agenda$
DECLARE
  v_org uuid;
  v_again uuid;
  v_appointment uuid;
  v_parallel uuid;
  v_count integer;
  v_cancelled boolean;
  v_start timestamptz := date_trunc('hour', transaction_timestamp() + interval '1 day');
BEGIN
  SELECT organization_id INTO v_org FROM medora.list_my_studios();
  IF v_org IS NULL THEN RAISE EXCEPTION 'Studio bootstrap failed'; END IF;

  SELECT organization_id INTO v_again
  FROM medora.bootstrap_my_studio('Nome ignorato perché lo studio esiste già');
  IF v_again IS DISTINCT FROM v_org THEN
    RAISE EXCEPTION 'Studio bootstrap must be idempotent for the same account';
  END IF;

  SELECT id INTO v_appointment
  FROM medora.create_my_appointment(
    v_org, 'Visita', v_start, v_start + interval '30 minutes', NULL
  );
  IF v_appointment IS NULL THEN RAISE EXCEPTION 'Appointment creation failed'; END IF;

  SELECT id INTO v_parallel
  FROM medora.create_my_appointment(
    v_org, 'Terapia', v_start, v_start + interval '30 minutes',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  );
  IF v_parallel IS NULL THEN RAISE EXCEPTION 'Different professionals must be allowed to work in parallel'; END IF;

  SELECT count(*) INTO v_count
  FROM medora.list_my_appointments(v_org, v_start - interval '1 minute', v_start + interval '1 hour');
  IF v_count <> 2 THEN RAISE EXCEPTION 'Expected two parallel appointments, got %', v_count; END IF;

  BEGIN
    PERFORM * FROM medora.create_my_appointment(
      v_org, 'Controllo', v_start + interval '10 minutes',
      v_start + interval '40 minutes', NULL
    );
    RAISE EXCEPTION 'Same-professional overlap was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '23P01' THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.create_my_appointment(
      v_org, 'Altro', transaction_timestamp() - interval '1 hour',
      transaction_timestamp() - interval '30 minutes', NULL
    );
    RAISE EXCEPTION 'Past appointment was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  SELECT medora.cancel_my_appointment(v_org, v_appointment) INTO v_cancelled;
  IF v_cancelled IS DISTINCT FROM true THEN RAISE EXCEPTION 'Appointment cancellation failed'; END IF;
  SELECT medora.cancel_my_appointment(v_org, v_parallel) INTO v_cancelled;
  IF v_cancelled IS DISTINCT FROM true THEN RAISE EXCEPTION 'Parallel appointment cancellation failed'; END IF;

  PERFORM set_config('request.jwt.claims', '{"sub":"edededed-eded-4ded-8ded-edededededed","session_id":"edededed-0000-4000-8000-edededededed","aal":"aal2"}', true);
  PERFORM set_config('request.jwt.claim.sub', 'edededed-eded-4ded-8ded-edededededed', true);
  BEGIN
    PERFORM * FROM medora.list_my_appointments(v_org, v_start - interval '1 minute', v_start + interval '1 hour');
    RAISE EXCEPTION 'Cross-tenant appointment access was unexpectedly allowed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$account_agenda$;

-- External busy intervals must block conflicting appointments at database level.
RESET ROLE;
SET LOCAL ROLE service_role;
DO $external_calendar_conflict_seed$
DECLARE
  v_org uuid;
  v_connection uuid;
  v_start timestamptz := date_trunc('hour', transaction_timestamp() + interval '1 day') + interval '3 hours';
BEGIN
  SELECT organization_id INTO v_org
  FROM medora.memberships
  WHERE user_subject = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
    AND status = 'active'
  LIMIT 1;

  INSERT INTO medora.calendar_connections(
    organization_id, professional_subject, connected_by, provider,
    external_account_label, external_calendar_id, credential_ciphertext, status
  ) VALUES (
    v_org, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'google',
    'doctor@example.invalid', 'primary', 'a.b.c', 'connected'
  )
  RETURNING id INTO v_connection;

  INSERT INTO medora.calendar_busy_slots(
    connection_id, organization_id, professional_subject,
    external_event_hash, starts_at, ends_at
  ) VALUES (
    v_connection, v_org, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    repeat('f', 64), v_start, v_start + interval '30 minutes'
  );
  PERFORM set_config('test.external_busy_start', v_start::text, true);
END
$external_calendar_conflict_seed$;

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","session_id":"cccccccc-0000-4000-8000-cccccccccccc","aal":"aal2"}', true);
  SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);
DO $external_calendar_conflict$
DECLARE
  v_org uuid;
  v_start timestamptz := current_setting('test.external_busy_start')::timestamptz;
BEGIN
  SELECT organization_id INTO v_org FROM medora.list_my_studios();
  BEGIN
    PERFORM * FROM medora.create_my_appointment(
      v_org, 'Visita', v_start, v_start + interval '30 minutes', NULL
    );
    RAISE EXCEPTION 'Appointment overlapping an external busy slot was unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '23P01' THEN
    NULL;
  END;
END
$external_calendar_conflict$;
ROLLBACK;

-- Appointment edit and role-scoped access tests.
BEGIN;
INSERT INTO medora.organizations(id,display_name) VALUES ('fefefefe-fefe-4fef-8fef-fefefefefefe','Studio agenda ruoli');
INSERT INTO medora.memberships(organization_id,user_subject,role,status) VALUES
 ('fefefefe-fefe-4fef-8fef-fefefefefefe','11111111-1111-4111-8111-111111111111','owner','active'),
 ('fefefefe-fefe-4fef-8fef-fefefefefefe','22222222-2222-4222-8222-222222222222','professional','active'),
 ('fefefefe-fefe-4fef-8fef-fefefefefefe','12121212-1212-4121-8121-121212121212','read_only','active');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","session_id":"11111111-0000-4000-8000-111111111111","aal":"aal2"}', true);
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
DO $agenda_owner_role$
DECLARE
  v_org uuid := 'fefefefe-fefe-4fef-8fef-fefefefefefe';
  v_start timestamptz := date_trunc('day',now()+interval '3 days') + interval '9 hours';
  v_owner_appt uuid;
  v_prof_appt uuid;
  v_count integer;
BEGIN
  SELECT id INTO v_owner_appt
  FROM medora.create_my_appointment(v_org,'Visita',v_start,v_start+interval '30 minutes',NULL);
  SELECT id INTO v_prof_appt
  FROM medora.create_my_appointment(v_org,'Terapia',v_start,v_start+interval '30 minutes','22222222-2222-4222-8222-222222222222');
  PERFORM set_config('test.owner_appt',v_owner_appt::text,true);
  PERFORM set_config('test.prof_appt',v_prof_appt::text,true);
  PERFORM * FROM medora.update_my_appointment(v_org,v_owner_appt,'Controllo',v_start+interval '1 hour',v_start+interval '90 minutes',NULL);
  SELECT count(*) INTO v_count FROM medora.list_my_appointments(v_org,v_start-interval '1 minute',v_start+interval '3 hours');
  IF v_count <> 2 THEN RAISE EXCEPTION 'Owner should see both professionals appointments'; END IF;
END
$agenda_owner_role$;

SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","session_id":"22222222-0000-4000-8000-222222222222","aal":"aal2"}', true);
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
DO $agenda_professional_role$
DECLARE
  v_org uuid := 'fefefefe-fefe-4fef-8fef-fefefefefefe';
  v_start timestamptz := date_trunc('day',now()+interval '3 days') + interval '9 hours';
  v_owner_appt uuid := current_setting('test.owner_appt')::uuid;
  v_prof_appt uuid := current_setting('test.prof_appt')::uuid;
  v_count integer;
  v_cancelled boolean;
BEGIN
  SELECT count(*) INTO v_count FROM medora.list_my_appointments(v_org,v_start-interval '1 minute',v_start+interval '3 hours');
  IF v_count <> 1 THEN RAISE EXCEPTION 'Professional must see only their own appointments'; END IF;
  BEGIN
    PERFORM * FROM medora.update_my_appointment(v_org,v_owner_appt,'Visita',v_start+interval '2 hours',v_start+interval '150 minutes',NULL);
    RAISE EXCEPTION 'Professional edited another professional appointment';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  SELECT medora.cancel_my_appointment(v_org,v_owner_appt) INTO v_cancelled;
  IF v_cancelled THEN RAISE EXCEPTION 'Professional cancelled another professional appointment'; END IF;
  PERFORM * FROM medora.update_my_appointment(v_org,v_prof_appt,'Controllo',v_start+interval '2 hours',v_start+interval '150 minutes',NULL);
END
$agenda_professional_role$;

SELECT set_config('request.jwt.claims', '{"sub":"12121212-1212-4121-8121-121212121212","session_id":"12121212-0000-4000-8000-121212121212","aal":"aal2"}', true);
SELECT set_config('request.jwt.claim.sub','12121212-1212-4121-8121-121212121212',true);
DO $agenda_readonly_role$
DECLARE
  v_org uuid := 'fefefefe-fefe-4fef-8fef-fefefefefefe';
  v_start timestamptz := date_trunc('day',now()+interval '4 days') + interval '9 hours';
BEGIN
  BEGIN
    PERFORM * FROM medora.create_my_appointment(v_org,'Visita',v_start,v_start+interval '30 minutes',NULL);
    RAISE EXCEPTION 'Read-only member created an appointment';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END
$agenda_readonly_role$;
ROLLBACK;

DO $account_agenda_privileges$
BEGIN
  IF NOT has_schema_privilege('authenticated', 'medora', 'USAGE') THEN
    RAISE EXCEPTION 'Authenticated users cannot access the restricted Medora API schema';
  END IF;
  IF has_schema_privilege('anon', 'medora', 'USAGE') THEN
    RAISE EXCEPTION 'Anonymous users must not access the Medora API schema';
  END IF;
  IF NOT has_function_privilege('authenticated', 'medora.bootstrap_my_studio(text)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'medora.list_my_studios()', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'medora.list_my_appointments(uuid,timestamptz,timestamptz)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'medora.create_my_appointment(uuid,text,timestamptz,timestamptz,text)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'medora.update_my_appointment(uuid,uuid,text,timestamptz,timestamptz,text)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'medora.cancel_my_appointment(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated account/agenda RPC grants are incomplete';
  END IF;
  IF has_function_privilege('anon', 'medora.bootstrap_my_studio(text)', 'EXECUTE') OR
     has_function_privilege('anon', 'medora.create_my_appointment(uuid,text,timestamptz,timestamptz,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous users must not execute account/agenda RPCs';
  END IF;
  IF has_table_privilege('authenticated', 'medora.appointments', 'SELECT') OR
     has_table_privilege('authenticated', 'medora.appointments', 'INSERT') THEN
    RAISE EXCEPTION 'Authenticated users must use the guarded agenda RPCs, not direct table grants';
  END IF;
END
$account_agenda_privileges$;


-- The privacy notice save operation is atomic and restricted to active owners/admins.
BEGIN;
SET LOCAL ROLE service_role;
DO $patient_notice_save$
DECLARE
  saved_version text;
  saved_controller text;
BEGIN
  SELECT version, controller_name INTO saved_version, saved_controller
  FROM medora.save_organization_patient_notice(
    '11111111-1111-4111-8111-111111111111',
    'user-a',
    repeat('3', 64),
    'Studio A aggiornato',
    'privacy-updated@example.invalid',
    repeat('Informativa aggiornata Studio A. ', 8)
  );
  IF saved_version <> repeat('3', 64) OR saved_controller <> 'Studio A aggiornato' THEN
    RAISE EXCEPTION 'Owner could not update the studio privacy notice';
  END IF;

  BEGIN
    PERFORM * FROM medora.save_organization_patient_notice(
      '11111111-1111-4111-8111-111111111111',
      'user-b',
      repeat('4', 64),
      'Tentativo non autorizzato',
      'privacy-b@example.invalid',
      repeat('Informativa non autorizzata. ', 8)
    );
    RAISE EXCEPTION 'A different studio owner modified this studio privacy notice';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$patient_notice_save$;
ROLLBACK;


-- Persistent practice cases contain checklist state only and remain tenant-isolated.
BEGIN;
SET LOCAL ROLE service_role;
DO $practice_case_seed$
DECLARE
  case_a uuid;
  case_b uuid;
BEGIN
  SELECT id INTO case_a
  FROM medora.save_practice_case(
    NULL,
    '11111111-1111-4111-8111-111111111111',
    'user-a',
    'practice_fse_readiness',
    'doctor',
    '[0,2]'::jsonb,
    'in_progress',
    NULL
  );
  SELECT id INTO case_b
  FROM medora.save_practice_case(
    NULL,
    '22222222-2222-4222-8222-222222222222',
    'user-b',
    'practice_record_audit',
    'nurse',
    '[1]'::jsonb,
    'in_progress',
    NULL
  );
  PERFORM set_config('test.practice_case_a', case_a::text, true);
  PERFORM set_config('test.practice_case_b', case_b::text, true);

  BEGIN
    PERFORM * FROM medora.save_practice_case(
      NULL,
      '11111111-1111-4111-8111-111111111111',
      'user-a',
      'practice_fse_readiness',
      'doctor',
      '[0,0]'::jsonb,
      'in_progress',
      NULL
    );
    RAISE EXCEPTION 'Duplicate checklist items were unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  -- Task/profession-specific checklist bounds must be enforced by the database RPC.
  BEGIN
    PERFORM * FROM medora.save_practice_case(
      NULL,
      '11111111-1111-4111-8111-111111111111',
      'user-a',
      'practice_fse_readiness',
      'doctor',
      '[6]'::jsonb,
      'in_progress',
      NULL
    );
    RAISE EXCEPTION 'A checklist index outside the doctor FSE checklist was accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.save_practice_case(
      NULL,
      '11111111-1111-4111-8111-111111111111',
      'user-a',
      'practice_record_audit',
      'physio',
      '[6]'::jsonb,
      'in_progress',
      NULL
    );
    RAISE EXCEPTION 'A checklist index outside the physiotherapist record checklist was accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.save_practice_case(
      NULL,
      '11111111-1111-4111-8111-111111111111',
      'user-a',
      'practice_studio_status',
      'nurse',
      '[4]'::jsonb,
      'in_progress',
      NULL
    );
    RAISE EXCEPTION 'A checklist index outside the studio status checklist was accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.save_practice_case(
      NULL,
      '11111111-1111-4111-8111-111111111111',
      'user-a',
      'practice_fse_readiness',
      'doctor',
      '[0,1,2,3,4]'::jsonb,
      'completed',
      NULL
    );
    RAISE EXCEPTION 'An incomplete checklist was accepted as completed';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  -- Full checklist completion remains valid.
  PERFORM * FROM medora.save_practice_case(
    NULL,
    '11111111-1111-4111-8111-111111111111',
    'user-a',
    'practice_fse_readiness',
    'doctor',
    '[0,1,2,3,4,5]'::jsonb,
    'completed',
    NULL
  );

  BEGIN
    PERFORM * FROM medora.save_practice_case(
      case_a,
      '11111111-1111-4111-8111-111111111111',
      'user-b',
      'practice_fse_readiness',
      'doctor',
      '[0,2]'::jsonb,
      'in_progress',
      NULL
    );
    RAISE EXCEPTION 'A different studio member updated another tenant case';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$practice_case_seed$;

SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'user-a';
DO $practice_case_rls$
DECLARE
  visible_cases integer;
BEGIN
  SELECT count(*) INTO visible_cases FROM medora.practice_cases;
  IF visible_cases <> 2 THEN
    RAISE EXCEPTION 'Practice case RLS failed: expected 2 tenant cases, got %', visible_cases;
  END IF;
END
$practice_case_rls$;

RESET ROLE;
SET LOCAL ROLE service_role;
DO $practice_case_delete$
DECLARE
  case_a uuid := current_setting('test.practice_case_a')::uuid;
  case_b uuid := current_setting('test.practice_case_b')::uuid;
  deleted boolean;
BEGIN
  BEGIN
    SELECT medora.delete_practice_case(
      case_a,
      '11111111-1111-4111-8111-111111111111',
      'user-b'
    ) INTO deleted;
    RAISE EXCEPTION 'A different studio member deleted another tenant case';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  SELECT medora.delete_practice_case(
    case_a,
    '11111111-1111-4111-8111-111111111111',
    'user-a'
  ) INTO deleted;
  IF deleted IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Practice case owner could not delete their case';
  END IF;

  SELECT medora.delete_practice_case(
    case_b,
    '22222222-2222-4222-8222-222222222222',
    'user-b'
  ) INTO deleted;
  IF deleted IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Practice case owner could not delete their own case';
  END IF;
END
$practice_case_delete$;
ROLLBACK;

DO $practice_case_privileges$
BEGIN
  IF NOT has_table_privilege('medora_app', 'medora.practice_cases', 'SELECT') OR
     NOT has_table_privilege('service_role', 'medora.practice_cases', 'INSERT') OR
     NOT has_table_privilege('service_role', 'medora.practice_cases', 'UPDATE') OR
     NOT has_table_privilege('service_role', 'medora.practice_cases', 'DELETE') THEN
    RAISE EXCEPTION 'Practice case table grants are incomplete';
  END IF;
  IF NOT has_function_privilege(
    'service_role',
    'medora.save_practice_case(uuid,uuid,text,text,text,jsonb,text,uuid)',
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'service_role',
    'medora.delete_practice_case(uuid,uuid,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Practice case RPC grants are incomplete';
  END IF;
  IF has_function_privilege(
    'authenticated',
    'medora.save_practice_case(uuid,uuid,text,text,text,jsonb,text,uuid)',
    'EXECUTE'
  ) OR has_function_privilege(
    'anon',
    'medora.delete_practice_case(uuid,uuid,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Practice case RPCs must remain server-only';
  END IF;
END
$practice_case_privileges$;


-- Non-health CRM fixtures use their own immutable sector-bound organizations.
INSERT INTO medora.organizations (id, display_name, sector_id) VALUES
  ('12121212-1212-4121-8121-121212121212', 'CRM Studio A', 'electric'),
  ('13131313-1313-4131-8131-131313131313', 'CRM Studio B', 'electric');
INSERT INTO medora.memberships (organization_id, user_subject, role, status) VALUES
  ('12121212-1212-4121-8121-121212121212', 'user-a', 'owner', 'active'),
  ('13131313-1313-4131-8131-131313131313', 'user-b', 'owner', 'active');

-- Professional CRM schema must remain tenant-isolated and unavailable to public roles.
DO $professional_crm_security$
BEGIN
  IF NOT (
    SELECT relrowsecurity AND relforcerowsecurity
    FROM pg_class WHERE oid = 'medora.professional_contacts'::regclass
  ) OR NOT (
    SELECT relrowsecurity AND relforcerowsecurity
    FROM pg_class WHERE oid = 'medora.professional_jobs'::regclass
  ) THEN
    RAISE EXCEPTION 'Professional CRM tables must enforce row-level security';
  END IF;

  IF NOT has_table_privilege('service_role', 'medora.professional_contacts', 'SELECT,INSERT,UPDATE,DELETE')
     OR NOT has_table_privilege('service_role', 'medora.professional_jobs', 'SELECT,INSERT,UPDATE,DELETE') THEN
    RAISE EXCEPTION 'Trusted service role must manage professional CRM records';
  END IF;

  IF has_table_privilege('anon', 'medora.professional_contacts', 'SELECT')
     OR has_table_privilege('authenticated', 'medora.professional_contacts', 'SELECT')
     OR has_table_privilege('anon', 'medora.professional_jobs', 'SELECT')
     OR has_table_privilege('authenticated', 'medora.professional_jobs', 'SELECT') THEN
    RAISE EXCEPTION 'Direct public or authenticated access to professional CRM tables is forbidden';
  END IF;
END
$professional_crm_security$;

BEGIN;
DO $professional_crm_contact_delete$
DECLARE
  selected_contact uuid;
  selected_job uuid;
  remaining_contact uuid;
BEGIN
  INSERT INTO medora.professional_contacts (
    organization_id, sector, display_name, created_by
  ) VALUES (
    '12121212-1212-4121-8121-121212121212', 'electric', 'CRM test contact', 'user-a'
  ) RETURNING id INTO selected_contact;

  INSERT INTO medora.professional_jobs (
    organization_id, contact_id, sector, title, created_by, updated_by
  ) VALUES (
    '12121212-1212-4121-8121-121212121212', selected_contact,
    'electric', 'CRM test work', 'user-a', 'user-a'
  ) RETURNING id INTO selected_job;

  DELETE FROM medora.professional_contacts WHERE id = selected_contact;
  SELECT contact_id INTO remaining_contact
  FROM medora.professional_jobs WHERE id = selected_job;

  IF remaining_contact IS NOT NULL THEN
    RAISE EXCEPTION 'Deleting a contact must preserve its work item without the contact link';
  END IF;
END
$professional_crm_contact_delete$;
ROLLBACK;

BEGIN;
INSERT INTO medora.professional_contacts (organization_id, sector, display_name, created_by) VALUES
  ('12121212-1212-4121-8121-121212121212', 'electric', 'CRM tenant A', 'user-a'),
  ('13131313-1313-4131-8131-131313131313', 'electric', 'CRM tenant B', 'user-b');
SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'user-a';
DO $professional_crm_tenant_isolation$
DECLARE
  visible_contacts integer;
BEGIN
  SELECT count(*) INTO visible_contacts FROM medora.professional_contacts;
  IF visible_contacts <> 1 THEN
    RAISE EXCEPTION 'Professional CRM tenant isolation failed: expected 1 contact, got %', visible_contacts;
  END IF;
END
$professional_crm_tenant_isolation$;
ROLLBACK;


-- Professional quote archive: tenant isolation, restricted grants and contact retention.
DO $professional_quotes_security$
BEGIN
  IF NOT (
    SELECT relrowsecurity AND relforcerowsecurity
    FROM pg_class WHERE oid = 'medora.professional_quotes'::regclass
  ) THEN
    RAISE EXCEPTION 'Professional quotes must enforce row-level security';
  END IF;
  IF NOT has_table_privilege('service_role', 'medora.professional_quotes', 'SELECT,INSERT,UPDATE,DELETE') THEN
    RAISE EXCEPTION 'Service role must manage professional quotes';
  END IF;
  IF NOT has_table_privilege('medora_app', 'medora.professional_quotes', 'SELECT') THEN
    RAISE EXCEPTION 'Application role must have read access through tenant RLS';
  END IF;
  IF has_table_privilege('anon', 'medora.professional_quotes', 'SELECT')
     OR has_table_privilege('authenticated', 'medora.professional_quotes', 'SELECT') THEN
    RAISE EXCEPTION 'Direct public or authenticated quote access is forbidden';
  END IF;
END
$professional_quotes_security$;

BEGIN;
INSERT INTO medora.professional_quotes (
  organization_id, sector, title, lines, vat_rate, subtotal, vat, total, created_by, updated_by
) VALUES
  ('12121212-1212-4121-8121-121212121212', 'electric', 'Quote tenant A',
   '[{"description":"Intervento","quantity":1,"unitPrice":100,"total":100}]'::jsonb,
   22, 100, 22, 122, 'user-a', 'user-a'),
  ('13131313-1313-4131-8131-131313131313', 'electric', 'Quote tenant B',
   '[{"description":"Intervento","quantity":1,"unitPrice":200,"total":200}]'::jsonb,
   22, 200, 44, 244, 'user-b', 'user-b');
SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'user-a';
DO $professional_quotes_tenant_isolation$
DECLARE
  visible_quotes integer;
BEGIN
  SELECT count(*) INTO visible_quotes FROM medora.professional_quotes;
  IF visible_quotes <> 1 THEN
    RAISE EXCEPTION 'Professional quote tenant isolation failed: expected 1 quote, got %', visible_quotes;
  END IF;
END
$professional_quotes_tenant_isolation$;
RESET ROLE;
ROLLBACK;

BEGIN;
DO $professional_quote_contact_retention$
DECLARE
  selected_contact uuid;
  selected_quote uuid;
  remaining_contact uuid;
BEGIN
  INSERT INTO medora.professional_contacts (
    organization_id, sector, display_name, created_by
  ) VALUES (
    '12121212-1212-4121-8121-121212121212', 'electric', 'Quote test contact', 'user-a'
  ) RETURNING id INTO selected_contact;

  INSERT INTO medora.professional_quotes (
    organization_id, contact_id, sector, title, lines, vat_rate, subtotal, vat, total, created_by, updated_by
  ) VALUES (
    '12121212-1212-4121-8121-121212121212', selected_contact, 'electric', 'Linked quote',
    '[{"description":"Materiali","quantity":2,"unitPrice":10,"total":20}]'::jsonb,
    22, 20, 4.40, 24.40, 'user-a', 'user-a'
  ) RETURNING id INTO selected_quote;

  DELETE FROM medora.professional_contacts WHERE id = selected_contact;
  SELECT contact_id INTO remaining_contact FROM medora.professional_quotes WHERE id = selected_quote;
  IF remaining_contact IS NOT NULL THEN
    RAISE EXCEPTION 'Deleting a CRM contact must preserve its quote without the contact link';
  END IF;
END
$professional_quote_contact_retention$;
ROLLBACK;


-- Quote revisions are append-only snapshots, tenant-isolated and server-managed.
DO $professional_quote_versions_security$
BEGIN
  IF NOT (
    SELECT relrowsecurity AND relforcerowsecurity
    FROM pg_class WHERE oid = 'medora.professional_quote_versions'::regclass
  ) THEN
    RAISE EXCEPTION 'Professional quote versions must enforce row-level security';
  END IF;
  IF NOT has_table_privilege('service_role', 'medora.professional_quote_versions', 'SELECT,INSERT,UPDATE,DELETE')
     OR NOT has_table_privilege('medora_app', 'medora.professional_quote_versions', 'SELECT') THEN
    RAISE EXCEPTION 'Professional quote version grants are incomplete';
  END IF;
  IF has_table_privilege('anon', 'medora.professional_quote_versions', 'SELECT')
     OR has_table_privilege('authenticated', 'medora.professional_quote_versions', 'SELECT') THEN
    RAISE EXCEPTION 'Direct public quote revision access is forbidden';
  END IF;
  IF NOT has_function_privilege('service_role', 'medora.capture_professional_quote_version()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Trusted service role must execute quote revision trigger';
  END IF;
  IF has_function_privilege('anon', 'medora.capture_professional_quote_version()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.capture_professional_quote_version()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Quote revision trigger function must remain private';
  END IF;
END
$professional_quote_versions_security$;

BEGIN;
DO $professional_quote_versions_capture$
DECLARE
  selected_quote uuid;
  revision_count integer;
  latest_status text;
BEGIN
  INSERT INTO medora.professional_quotes (
    organization_id, sector, title, lines, vat_rate, subtotal, vat, total, created_by, updated_by
  ) VALUES (
    '12121212-1212-4121-8121-121212121212', 'electric', 'Revision test',
    '[{"description":"Intervento","quantity":1,"unitPrice":100,"total":100}]'::jsonb,
    22, 100, 22, 122, 'user-a', 'user-a'
  ) RETURNING id INTO selected_quote;

  UPDATE medora.professional_quotes
    SET status = 'sent', updated_by = 'user-a', updated_at = now()
    WHERE id = selected_quote;

  SELECT count(*) INTO revision_count
    FROM medora.professional_quote_versions WHERE quote_id = selected_quote;
  SELECT snapshot->>'status' INTO latest_status
    FROM medora.professional_quote_versions
    WHERE quote_id = selected_quote ORDER BY version_number DESC LIMIT 1;

  IF revision_count <> 2 OR latest_status <> 'sent' THEN
    RAISE EXCEPTION 'Quote revision trigger failed: expected 2 snapshots and latest status sent';
  END IF;
END
$professional_quote_versions_capture$;
ROLLBACK;

BEGIN;
INSERT INTO medora.professional_quotes (
  organization_id, sector, title, lines, vat_rate, subtotal, vat, total, created_by, updated_by
) VALUES
  ('12121212-1212-4121-8121-121212121212', 'electric', 'Quote history tenant A',
   '[{"description":"A","quantity":1,"unitPrice":100,"total":100}]'::jsonb, 22, 100, 22, 122, 'user-a', 'user-a'),
  ('13131313-1313-4131-8131-131313131313', 'electric', 'Quote history tenant B',
   '[{"description":"B","quantity":1,"unitPrice":200,"total":200}]'::jsonb, 22, 200, 44, 244, 'user-b', 'user-b');
SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'user-a';
DO $professional_quote_versions_tenant_isolation$
DECLARE
  visible_versions integer;
BEGIN
  SELECT count(*) INTO visible_versions FROM medora.professional_quote_versions;
  IF visible_versions <> 1 THEN
    RAISE EXCEPTION 'Quote revision tenant isolation failed: expected 1 version, got %', visible_versions;
  END IF;
END
$professional_quote_versions_tenant_isolation$;
RESET ROLE;
ROLLBACK;


-- Professional job calendar links are tenant-isolated and server-managed.
DO $professional_job_calendar_security$
BEGIN
  IF NOT (
    SELECT relrowsecurity AND relforcerowsecurity
    FROM pg_class WHERE oid = 'medora.professional_job_calendar_events'::regclass
  ) THEN
    RAISE EXCEPTION 'Professional job calendar events must enforce row-level security';
  END IF;
  IF NOT has_table_privilege('service_role', 'medora.professional_job_calendar_events', 'SELECT,INSERT,UPDATE,DELETE')
     OR NOT has_table_privilege('medora_app', 'medora.professional_job_calendar_events', 'SELECT') THEN
    RAISE EXCEPTION 'Professional job calendar grants are incomplete';
  END IF;
  IF has_table_privilege('anon', 'medora.professional_job_calendar_events', 'SELECT')
     OR has_table_privilege('authenticated', 'medora.professional_job_calendar_events', 'SELECT') THEN
    RAISE EXCEPTION 'Direct public calendar event access is forbidden';
  END IF;
END
$professional_job_calendar_security$;

DO $professional_job_schedule_constraints$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'medora.professional_jobs'::regclass
      AND conname = 'professional_jobs_schedule_pair_check'
  ) THEN
    RAISE EXCEPTION 'Professional job schedule constraint is missing';
  END IF;
END
$professional_job_schedule_constraints$;
