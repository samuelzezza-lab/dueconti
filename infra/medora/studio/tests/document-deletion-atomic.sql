-- Verify document metadata cleanup and its final audit event are atomic.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('66666666-6666-4666-8666-666666666666', 'Studio Document Delete');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES
  ('66666666-6666-4666-8666-666666666666', 'doc-owner', 'owner', 'active'),
  ('66666666-6666-4666-8666-666666666666', 'doc-assistant', 'assistant', 'active');

INSERT INTO medora.documents(
  id, organization_id, uploaded_by, object_key, detected_media_type,
  byte_size, content_sha256, scan_status
) VALUES
  ('66666666-6666-4666-8666-666666666661',
   '66666666-6666-4666-8666-666666666666',
   'doc-owner',
   '66666666-6666-4666-8666-666666666666/66666666-6666-4666-8666-666666666661/file.pdf',
   'application/pdf', 100, repeat('a',64), 'clean'),
  ('66666666-6666-4666-8666-666666666662',
   '66666666-6666-4666-8666-666666666666',
   'doc-owner',
   '66666666-6666-4666-8666-666666666666/66666666-6666-4666-8666-666666666662/file.pdf',
   'application/pdf', 100, repeat('b',64), 'clean');

SELECT set_config('medora.user_subject', 'doc-owner', true);

INSERT INTO medora.patient_message_versions(
  id, organization_id, document_id, language, content_object_key,
  content_sha256, approved_by, approved_at, version_number
) VALUES (
  '66666666-6666-4666-8666-666666666663',
  '66666666-6666-4666-8666-666666666666',
  '66666666-6666-4666-8666-666666666661',
  'it',
  '66666666-6666-4666-8666-666666666666/66666666-6666-4666-8666-666666666661/patient/it-v1.txt',
  repeat('c',64), 'doc-owner', now(), 1
);

INSERT INTO medora.qr_shares(
  id, organization_id, document_id, patient_message_version_id, created_by,
  token_sha256, expires_at, max_views, view_count
) VALUES (
  '66666666-6666-4666-8666-666666666664',
  '66666666-6666-4666-8666-666666666666',
  '66666666-6666-4666-8666-666666666661',
  '66666666-6666-4666-8666-666666666663',
  'doc-owner', repeat('d',64), now() + interval '10 minutes', 1, 0
);

DO $document_delete_tests$
DECLARE
  deleted boolean;
  remaining integer;
  audit_count integer;
BEGIN
  IF NOT has_function_privilege('service_role', 'medora.complete_document_deletion(uuid,uuid,text,integer,integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.complete_document_deletion(uuid,uuid,text,integer,integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'medora.complete_document_deletion(uuid,uuid,text,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Document deletion RPC must be callable only by the server service_role';
  END IF;
  BEGIN
    PERFORM medora.complete_document_deletion(
      '66666666-6666-4666-8666-666666666666',
      '66666666-6666-4666-8666-666666666661',
      'doc-assistant', 1, 2
    );
    RAISE EXCEPTION 'Assistant without documents:delete permission deleted a document';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM medora.complete_document_deletion(
      '66666666-6666-4666-8666-666666666666',
      '66666666-6666-4666-8666-666666666661',
      'doc-owner', 1, 2
    );
    RAISE EXCEPTION 'Document with an active QR was deleted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  SELECT count(*) INTO remaining FROM medora.documents
  WHERE id = '66666666-6666-4666-8666-666666666661';
  IF remaining <> 1 THEN RAISE EXCEPTION 'Active QR failure must leave document metadata intact'; END IF;

  UPDATE medora.qr_shares SET revoked_at = now()
  WHERE id = '66666666-6666-4666-8666-666666666664';

  SELECT medora.complete_document_deletion(
    '66666666-6666-4666-8666-666666666666',
    '66666666-6666-4666-8666-666666666661',
    'doc-owner', 1, 2
  ) INTO deleted;
  IF deleted IS DISTINCT FROM true THEN RAISE EXCEPTION 'Document deletion did not complete'; END IF;

  SELECT count(*) INTO remaining FROM medora.documents
  WHERE id = '66666666-6666-4666-8666-666666666661';
  IF remaining <> 0 THEN RAISE EXCEPTION 'Document metadata remains after deletion'; END IF;

  SELECT count(*) INTO remaining FROM medora.patient_message_versions
  WHERE document_id = '66666666-6666-4666-8666-666666666661';
  IF remaining <> 0 THEN RAISE EXCEPTION 'Approved patient versions remain after deletion'; END IF;

  SELECT count(*) INTO remaining FROM medora.qr_shares
  WHERE document_id = '66666666-6666-4666-8666-666666666661';
  IF remaining <> 0 THEN RAISE EXCEPTION 'QR shares remain after deletion'; END IF;

  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = '66666666-6666-4666-8666-666666666666'
    AND action = 'document_deleted'
    AND resource_id = '66666666-6666-4666-8666-666666666661';
  IF audit_count <> 1 THEN RAISE EXCEPTION 'Final deletion audit event missing or duplicated'; END IF;

  SELECT medora.complete_document_deletion(
    '66666666-6666-4666-8666-666666666666',
    '66666666-6666-4666-8666-666666666699',
    'doc-owner', 0, 0
  ) INTO deleted;
  IF deleted IS DISTINCT FROM false THEN RAISE EXCEPTION 'Missing document should return false'; END IF;
END
$document_delete_tests$;

ROLLBACK;
