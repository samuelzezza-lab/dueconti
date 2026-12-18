-- Department-scoped tenant isolation tests. Run after all studio migrations.
BEGIN;
SET LOCAL medora.user_subject = 'enterprise-test-administrator';

INSERT INTO medora.organizations (id, display_name, access_scope, mfa_required) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Enterprise Hospital A', 'department', true);
DO $department_mfa_guard$
BEGIN
  BEGIN
    UPDATE medora.organizations
    SET mfa_required = false
    WHERE id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    RAISE EXCEPTION 'Department-scoped organization unexpectedly disabled mandatory MFA';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END
$department_mfa_guard$;

INSERT INTO medora.memberships (organization_id, user_subject, role, status) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'hospital-user-a', 'professional', 'active'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'hospital-user-b', 'professional', 'active'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'hospital-admin', 'admin', 'active');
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

SET LOCAL ROLE service_role;
DO $department_admin_rpc$
DECLARE
  v_department_id uuid;
BEGIN
  BEGIN
    PERFORM medora.create_organization_unit(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'Unauthorized Unit', 'NOPE', 'hospital-user-a'
    );
    RAISE EXCEPTION 'Professional unexpectedly created a department';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  v_department_id := medora.create_organization_unit(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'Emergency', 'ER', 'hospital-admin'
  );
  IF v_department_id IS NULL THEN
    RAISE EXCEPTION 'Department creation RPC returned no identifier';
  END IF;
  IF NOT medora.assign_organization_unit_member(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    v_department_id, 'hospital-user-a', 'hospital-admin'
  ) THEN
    RAISE EXCEPTION 'Department assignment RPC did not create an assignment';
  END IF;
  IF NOT medora.revoke_organization_unit_member(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    v_department_id, 'hospital-user-a', 'hospital-admin'
  ) THEN
    RAISE EXCEPTION 'Department revocation RPC did not revoke the assignment';
  END IF;
END
$department_admin_rpc$;

DO $service_role_department_guard$
BEGIN
  IF NOT medora.can_access_resource_department(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'aaaaaaaa-eeee-4aaa-8aaa-aaaaaaaaaaaa',
    'hospital-user-a'
  ) THEN
    RAISE EXCEPTION 'Service-role guard denied the assigned department';
  END IF;
  IF medora.can_access_resource_department(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'bbbbbbbb-eeee-4bbb-8bbb-bbbbbbbbbbbb',
    'hospital-user-a'
  ) THEN
    RAISE EXCEPTION 'Service-role guard allowed cross-department access';
  END IF;
  IF medora.can_access_resource_department(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    NULL,
    'hospital-user-a'
  ) THEN
    RAISE EXCEPTION 'Service-role guard allowed an unassigned department resource';
  END IF;
  IF medora.can_access_resource_department(
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'aaaaaaaa-eeee-4aaa-8aaa-aaaaaaaaaaaa',
    'unknown-user'
  ) THEN
    RAISE EXCEPTION 'Service-role guard allowed a non-member';
  END IF;
END
$service_role_department_guard$;
RESET ROLE;

DO $audit_integrity$
DECLARE
  audit_count integer;
  unscoped_count integer;
BEGIN
  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
    AND action IN ('department_created', 'department_membership_assigned', 'department_membership_revoked');
  IF audit_count <> 7 THEN
    RAISE EXCEPTION 'Expected seven enterprise administration audit records, got %', audit_count;
  END IF;
  SELECT count(*) INTO unscoped_count FROM medora.audit_events
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
    AND action IN ('department_created', 'department_membership_assigned', 'department_membership_revoked')
    AND department_id IS NULL;
  IF unscoped_count <> 0 THEN
    RAISE EXCEPTION 'Enterprise department audit events must retain department attribution; got % unscoped events', unscoped_count;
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
  visible_units integer;
  visible_assignments integer;
  can_access_other_department boolean;
BEGIN
  SELECT count(*) INTO visible_count
  FROM medora.documents
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  IF visible_count <> 1 THEN
    RAISE EXCEPTION 'Department A must see exactly one document; got %', visible_count;
  END IF;

  SELECT count(*) INTO visible_units FROM medora.organization_units
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  IF visible_units <> 1 THEN
    RAISE EXCEPTION 'Department A must see only its assigned unit; got %', visible_units;
  END IF;

  SELECT count(*) INTO visible_assignments FROM medora.membership_units
  WHERE organization_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  IF visible_assignments <> 1 THEN
    RAISE EXCEPTION 'Department A must see only its own assignment; got %', visible_assignments;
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
