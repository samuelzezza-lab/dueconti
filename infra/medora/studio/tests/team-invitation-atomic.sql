-- Verify invitation creation, authorization, limits and audit are atomic.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('77777777-7777-4777-8777-777777777771', 'Studio Inviti Atomici');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES
  ('77777777-7777-4777-8777-777777777771', 'invite-owner', 'owner', 'active'),
  ('77777777-7777-4777-8777-777777777771', 'invite-admin', 'admin', 'active'),
  ('77777777-7777-4777-8777-777777777771', 'invite-professional', 'professional', 'active');

DO $invitation_tests$
DECLARE
  created_id uuid;
  audit_count integer;
  invitation_count integer;
BEGIN
  IF NOT has_function_privilege('service_role', 'medora.create_team_invitation(uuid,text,text,text,text,timestamptz)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.create_team_invitation(uuid,text,text,text,text,timestamptz)', 'EXECUTE')
     OR has_function_privilege('anon', 'medora.create_team_invitation(uuid,text,text,text,text,timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Invitation creation RPC must be server-role only';
  END IF;

  SELECT invitation_id INTO created_id
  FROM medora.create_team_invitation(
    '77777777-7777-4777-8777-777777777771',
    'collega@example.invalid', 'professional', repeat('a',64),
    'invite-owner', now() + interval '7 days'
  );
  IF created_id IS NULL THEN RAISE EXCEPTION 'Owner invitation was not created'; END IF;

  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = '77777777-7777-4777-8777-777777777771'
    AND action = 'team_invitation_created'
    AND resource_id = created_id;
  IF audit_count <> 1 THEN RAISE EXCEPTION 'Invitation must have exactly one audit event'; END IF;

  BEGIN
    PERFORM * FROM medora.create_team_invitation(
      '77777777-7777-4777-8777-777777777771',
      'collega@example.invalid', 'assistant', repeat('b',64),
      'invite-owner', now() + interval '7 days'
    );
    RAISE EXCEPTION 'Duplicate pending invitation was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.create_team_invitation(
      '77777777-7777-4777-8777-777777777771',
      'unauthorized@example.invalid', 'assistant', repeat('c',64),
      'invite-professional', now() + interval '7 days'
    );
    RAISE EXCEPTION 'Professional created a team invitation';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.create_team_invitation(
      '77777777-7777-4777-8777-777777777771',
      'admin-role@example.invalid', 'admin', repeat('d',64),
      'invite-admin', now() + interval '7 days'
    );
    RAISE EXCEPTION 'Admin invited another admin';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.create_team_invitation(
      '77777777-7777-4777-8777-777777777771',
      'too-long@example.invalid', 'assistant', repeat('e',64),
      'invite-owner', now() + interval '8 days'
    );
    RAISE EXCEPTION 'Invitation longer than seven days was accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;

  SELECT count(*) INTO invitation_count FROM medora.team_invitations
  WHERE organization_id = '77777777-7777-4777-8777-777777777771';
  IF invitation_count <> 1 THEN RAISE EXCEPTION 'Failed invitation attempts left invitation rows'; END IF;

  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = '77777777-7777-4777-8777-777777777771'
    AND action = 'team_invitation_created';
  IF audit_count <> 1 THEN RAISE EXCEPTION 'Failed invitation attempts left audit rows'; END IF;
END
$invitation_tests$;

ROLLBACK;
