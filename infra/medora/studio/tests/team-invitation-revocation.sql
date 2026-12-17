-- Verify atomic collaborator invitation revocation and audit.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('44444444-4444-4444-8444-444444444444', 'Studio Revoca');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES
  ('44444444-4444-4444-8444-444444444444', 'owner-revoke', 'owner', 'active'),
  ('44444444-4444-4444-8444-444444444444', 'admin-revoke', 'admin', 'active');

INSERT INTO medora.team_invitations(
  id, organization_id, email, role, token_sha256, created_by, expires_at
) VALUES
  ('44444444-4444-4444-8444-444444444401', '44444444-4444-4444-8444-444444444444',
   'collab-revoke@example.invalid', 'professional', repeat('e',64), 'owner-revoke', now() + interval '7 days'),
  ('44444444-4444-4444-8444-444444444402', '44444444-4444-4444-8444-444444444444',
   'admin-revoke@example.invalid', 'admin', repeat('f',64), 'owner-revoke', now() + interval '7 days');

DO $revoke_tests$
DECLARE
  revoked_count integer;
  audit_count integer;
BEGIN
  SELECT count(*) INTO revoked_count
  FROM medora.revoke_team_invitation(
    '44444444-4444-4444-8444-444444444444',
    '44444444-4444-4444-8444-444444444401',
    'owner-revoke'
  );
  IF revoked_count <> 1 THEN
    RAISE EXCEPTION 'Owner could not revoke a pending collaborator invitation';
  END IF;

  SELECT count(*) INTO audit_count
  FROM medora.audit_events
  WHERE organization_id = '44444444-4444-4444-8444-444444444444'
    AND action = 'team_invitation_revoked'
    AND resource_id = '44444444-4444-4444-8444-444444444401';
  IF audit_count <> 1 THEN
    RAISE EXCEPTION 'Revocation and audit event were not committed together';
  END IF;

  SELECT count(*) INTO revoked_count
  FROM medora.revoke_team_invitation(
    '44444444-4444-4444-8444-444444444444',
    '44444444-4444-4444-8444-444444444401',
    'owner-revoke'
  );
  IF revoked_count <> 0 THEN
    RAISE EXCEPTION 'A revoked invitation was revoked a second time';
  END IF;

  BEGIN
    PERFORM * FROM medora.revoke_team_invitation(
      '44444444-4444-4444-8444-444444444444',
      '44444444-4444-4444-8444-444444444402',
      'admin-revoke'
    );
    RAISE EXCEPTION 'An admin revoked an owner-only admin invitation';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.revoke_team_invitation(
      '44444444-4444-4444-8444-444444444444',
      '44444444-4444-4444-8444-444444444402',
      'not-a-member'
    );
    RAISE EXCEPTION 'A non-member revoked an invitation';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$revoke_tests$;

ROLLBACK;
