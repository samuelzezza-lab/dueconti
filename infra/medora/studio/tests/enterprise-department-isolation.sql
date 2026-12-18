-- Department-scoped tenant isolation tests. Run after all studio migrations.
BEGIN;
SET LOCAL medora.user_subject = 'enterprise-test-administrator';

INSERT INTO medora.organizations (id, display_name, access_scope) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Enterprise Hospital A', 'department');
INSERT INTO medora.memberships (organization_id, user_subject, role, status) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'hospital-user-a', 'professional', 'active'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'hospital-user-b', 'professional', 'active');
INSERT INTO medora.organization_units (id, organization_id, name, unit_code) VALUES
  ('aaaaaaaa-eeee-4aaa-8aaa-aaaaaaaaaaaa', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Cardiology', 'CARD'),
  ('bbbbbbbb-eeee-4bbb-8bbb-bbbbbbbbbbbb', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Radiology', 'RAD');
INSERT INTO medora.membership_units (organization_id, department_id, user_subject) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'aaaaaaaa-eeee-4aaa-8aaa-aaaaaaaaaaaa', 'hospital-user-a'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'bbbbbbbb-eeee-4bbb-8bbb-bbbbbbbbbbbb', 'hospital-user-b');
INSERT INTO medora.documents (
  id, organization_id, department_id, uploaded_by, object_key,
  detected_media_type, byte_size, content_sha256, scan_status
) VALUES
  ('11111111-eeee-4111-8111-111111111111',
   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
   'aaaaaaaa-eeee-4aaa-8aaa-aaaaaaaaaaaa',
   'hospital-user-a', 'enterprise/card/document-a.pdf',
   'application/pdf', 100, repeat('a',64), 'clean'),
  ('22222222-eeee-4222-8222-eeeeeeeeeeee',
   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
   'bbbbbbbb-eeee-4bbb-8bbb-bbbbbbbbbbbb',
   'hospital-user-b', 'enterprise/rad/document-b.pdf',
   'application/pdf', 100, repeat('b',64), 'clean');

DO $audit_integrity$
DECLARE
  audit_count integer;
BEGIN
  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
    AND action IN ('department_created', 'department_membership_assigned');
  IF audit_count <> 4 THEN
    RAISE EXCEPTION 'Expected four enterprise administration audit records, got %', audit_count;
  END IF;
  BEGIN
    UPDATE medora.audit_events SET metadata = '{}'::jsonb
    WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    RAISE EXCEPTION 'Audit event update unexpectedly succeeded';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'Audit event update unexpectedly succeeded' THEN RAISE; END IF;
  END;
END
$audit_integrity$;

SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'hospital-user-a';

DO $department_isolation$
DECLARE
  visible_count integer;
  can_access_other_department boolean;
BEGIN
  SELECT count(*) INTO visible_count
  FROM medora.documents
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  IF visible_count <> 1 THEN
    RAISE EXCEPTION 'Department A must see exactly one document; got %', visible_count;
  END IF;

  SELECT medora.has_resource_department_access(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'bbbbbbbb-eeee-4bbb-8bbb-bbbbbbbbbbbb'
  ) INTO can_access_other_department;
  IF can_access_other_department THEN
    RAISE EXCEPTION 'Department A unexpectedly has access to Department B';
  END IF;

  IF NOT medora.has_resource_department_access(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'aaaaaaaa-eeee-4aaa-8aaa-aaaaaaaaaaaa'
  ) THEN
    RAISE EXCEPTION 'Department A cannot access its assigned unit';
  END IF;

  BEGIN
    INSERT INTO medora.documents (
      organization_id, department_id, uploaded_by, object_key,
      detected_media_type, byte_size, content_sha256, scan_status
    ) VALUES (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'bbbbbbbb-eeee-4bbb-8bbb-bbbbbbbbbbbb',
      'hospital-user-a', 'enterprise/rad/unauthorized.pdf',
      'application/pdf', 100, repeat('c',64), 'clean'
    );
    RAISE EXCEPTION 'Cross-department document insertion unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$department_isolation$;

ROLLBACK;
