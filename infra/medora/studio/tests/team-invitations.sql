-- End-to-end SQL checks for collaborator invitation acceptance.
-- Run after all Sanità360 migrations in the disposable CI database.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('33333333-3333-4333-8333-333333333333', 'Studio Inviti');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES ('33333333-3333-4333-8333-333333333333', 'owner-invites', 'owner', 'active');

INSERT INTO auth.users(id, email, email_confirmed_at) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'collaboratore@example.invalid', now()),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'altro@example.invalid', now()),
  ('99999999-9999-4999-8999-999999999999', 'scaduto@example.invalid', now()),
  ('88888888-8888-4888-8888-888888888888', 'invito-revocato@example.invalid', now()),
  ('77777777-7777-4777-8777-777777777777', 'sessione-revocata@example.invalid', now());

INSERT INTO auth.sessions(id, user_id, not_after) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', NULL),
  ('ffffffff-ffff-4fff-8fff-fffffffffff1', 'ffffffff-ffff-4fff-8fff-ffffffffffff', NULL),
  ('99999999-9999-4999-8999-999999999991', '99999999-9999-4999-8999-999999999999', NULL),
  ('88888888-8888-4888-8888-888888888881', '88888888-8888-4888-8888-888888888888', NULL),
  ('77777777-7777-4777-8777-777777777771', '77777777-7777-4777-8777-777777777777', now() - interval '1 minute');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES ('33333333-3333-4333-8333-333333333333', 'admin-revocato', 'admin', 'active');

INSERT INTO medora.team_invitations(
  organization_id, email, role, token_sha256, created_by, expires_at
) VALUES
  ('33333333-3333-4333-8333-333333333333', 'collaboratore@example.invalid',
   'professional', repeat('a', 64), 'owner-invites', now() + interval '7 days'),
  ('33333333-3333-4333-8333-333333333333', 'scaduto@example.invalid',
   'assistant', repeat('b', 64), 'owner-invites', now() - interval '1 minute'),
  ('33333333-3333-4333-8333-333333333333', 'invito-revocato@example.invalid',
   'professional', repeat('c', 64), 'admin-revocato', now() + interval '7 days'),
  ('33333333-3333-4333-8333-333333333333', 'sessione-revocata@example.invalid',
   'professional', repeat('d', 64), 'owner-invites', now() + interval '7 days');

UPDATE medora.memberships SET status = 'suspended'
WHERE organization_id = '33333333-3333-4333-8333-333333333333'
  AND user_subject = 'admin-revocato';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'ffffffff-ffff-4fff-8fff-ffffffffffff', true);
SELECT set_config('request.jwt.claims', '{"session_id":"ffffffff-ffff-4fff-8fff-fffffffffff1","aal":"aal2"}', true);

DO $invitation_email_binding$
BEGIN
  BEGIN
    PERFORM * FROM medora.accept_team_invitation(repeat('a', 64));
    RAISE EXCEPTION 'An invitation was accepted by an account with a different email';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$invitation_email_binding$;

SELECT set_config('request.jwt.claim.sub', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', true);
SELECT set_config('request.jwt.claims', '{"session_id":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01","aal":"aal2"}', true);

DO $invitation_acceptance$
DECLARE
  accepted_org uuid;
  accepted_role text;
  accepted_count integer;
BEGIN
  SELECT organization_id, role INTO accepted_org, accepted_role
  FROM medora.accept_team_invitation(repeat('a', 64));

  IF accepted_org <> '33333333-3333-4333-8333-333333333333'::uuid
     OR accepted_role <> 'professional' THEN
    RAISE EXCEPTION 'Invitation did not grant the expected organization and role';
  END IF;

  SELECT count(*) INTO accepted_count
  FROM medora.list_my_studios()
  WHERE organization_id = accepted_org AND role = 'professional';
  IF accepted_count <> 1 THEN
    RAISE EXCEPTION 'Invitation acceptance did not create exactly one active membership';
  END IF;


  BEGIN
    PERFORM * FROM medora.accept_team_invitation(repeat('a', 64));
    RAISE EXCEPTION 'A single-use invitation was accepted twice';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$invitation_acceptance$;

SELECT set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999999', true);
SELECT set_config('request.jwt.claims', '{"session_id":"99999999-9999-4999-8999-999999999991","aal":"aal2"}', true);

DO $invitation_expiry$
BEGIN
  BEGIN
    PERFORM * FROM medora.accept_team_invitation(repeat('b', 64));
    RAISE EXCEPTION 'An expired invitation was accepted';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$invitation_expiry$;

SELECT set_config('request.jwt.claim.sub', '88888888-8888-4888-8888-888888888888', true);
SELECT set_config('request.jwt.claims', '{"session_id":"88888888-8888-4888-8888-888888888881","aal":"aal2"}', true);

DO $invitation_creator_revoked$
BEGIN
  BEGIN
    PERFORM * FROM medora.accept_team_invitation(repeat('c', 64));
    RAISE EXCEPTION 'An invitation created by a suspended administrator was accepted';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$invitation_creator_revoked$;

SELECT set_config('request.jwt.claim.sub', '77777777-7777-4777-8777-777777777777', true);
SELECT set_config('request.jwt.claims', '{"session_id":"77777777-7777-4777-8777-777777777771","aal":"aal2"}', true);

DO $invitation_session_revoked$
BEGIN
  BEGIN
    PERFORM * FROM medora.accept_team_invitation(repeat('d', 64));
    RAISE EXCEPTION 'An invitation was accepted using a revoked Auth session';
  EXCEPTION WHEN SQLSTATE '28000' THEN
    NULL;
  END;
END
$invitation_session_revoked$;

RESET ROLE;

DO $invitation_audit$
DECLARE
  audit_count integer;
BEGIN
  SELECT count(*) INTO audit_count
  FROM medora.audit_events
  WHERE organization_id = '33333333-3333-4333-8333-333333333333'
    AND action = 'team_invitation_accepted'
    AND actor_subject = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  IF audit_count <> 1 THEN
    RAISE EXCEPTION 'Invitation acceptance must create exactly one audit event';
  END IF;
END
$invitation_audit$;

ROLLBACK;
