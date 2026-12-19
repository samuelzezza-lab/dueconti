-- Verifies that an active member of one organization cannot read or write another tenant's documents or memberships.
BEGIN;

INSERT INTO medora.organizations (id, display_name) VALUES
  ('a1111111-1111-4111-8111-111111111111', 'Tenant isolation A'),
  ('b2222222-2222-4222-8222-222222222222', 'Tenant isolation B');

INSERT INTO medora.memberships (organization_id, user_subject, role, status) VALUES
  ('a1111111-1111-4111-8111-111111111111', 'tenant-user-a', 'professional', 'active'),
  ('b2222222-2222-4222-8222-222222222222', 'tenant-user-b', 'professional', 'active');

INSERT INTO medora.documents (
  id, organization_id, uploaded_by, object_key,
  detected_media_type, byte_size, content_sha256, scan_status
) VALUES
  ('a3333333-3333-4333-8333-333333333333',
   'a1111111-1111-4111-8111-111111111111',
   'tenant-user-a',
   'a1111111-1111-4111-8111-111111111111/a3333333-3333-4333-8333-333333333333/a.pdf',
   'application/pdf', 100, repeat('a', 64), 'clean'),
  ('b4444444-4444-4444-8444-444444444444',
   'b2222222-2222-4222-8222-222222222222',
   'tenant-user-b',
   'b2222222-2222-4222-8222-222222222222/b4444444-4444-4444-8444-444444444444/b.pdf',
   'application/pdf', 100, repeat('b', 64), 'clean');

SET LOCAL ROLE medora_app;
SET LOCAL medora.user_subject = 'tenant-user-a';

DO $cross_tenant_read$
DECLARE
  own_documents integer;
  foreign_documents integer;
  own_memberships integer;
  foreign_memberships integer;
BEGIN
  SELECT count(*) INTO own_documents
  FROM medora.documents
  WHERE organization_id = 'a1111111-1111-4111-8111-111111111111';
  IF own_documents <> 1 THEN
    RAISE EXCEPTION 'Tenant A member must see its own document; got %', own_documents;
  END IF;

  SELECT count(*) INTO foreign_documents
  FROM medora.documents
  WHERE organization_id = 'b2222222-2222-4222-8222-222222222222';
  IF foreign_documents <> 0 THEN
    RAISE EXCEPTION 'Tenant A member saw % document(s) belonging to tenant B', foreign_documents;
  END IF;

  SELECT count(*) INTO own_memberships
  FROM medora.memberships
  WHERE organization_id = 'a1111111-1111-4111-8111-111111111111';
  IF own_memberships <> 1 THEN
    RAISE EXCEPTION 'Tenant A member must see its own membership; got %', own_memberships;
  END IF;

  SELECT count(*) INTO foreign_memberships
  FROM medora.memberships
  WHERE organization_id = 'b2222222-2222-4222-8222-222222222222';
  IF foreign_memberships <> 0 THEN
    RAISE EXCEPTION 'Tenant A member saw % membership(s) belonging to tenant B', foreign_memberships;
  END IF;

  IF medora.is_org_member('b2222222-2222-4222-8222-222222222222') THEN
    RAISE EXCEPTION 'Tenant A subject was incorrectly treated as a member of tenant B';
  END IF;

  BEGIN
    INSERT INTO medora.documents (
      organization_id, uploaded_by, object_key,
      detected_media_type, byte_size, content_sha256, scan_status
    ) VALUES (
      'b2222222-2222-4222-8222-222222222222',
      'tenant-user-a',
      'b2222222-2222-4222-8222-222222222222/unauthorized.pdf',
      'application/pdf', 100, repeat('c', 64), 'clean'
    );
    RAISE EXCEPTION 'Cross-tenant document insertion unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$cross_tenant_read$;

ROLLBACK;
