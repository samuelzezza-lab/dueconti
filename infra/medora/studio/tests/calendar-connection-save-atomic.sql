-- Verify calendar connection persistence and audit are atomic and role-scoped.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('99999999-9999-4999-8999-999999999991', 'Studio OAuth Atomic');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES
  ('99999999-9999-4999-8999-999999999991', 'oauth-owner', 'owner', 'active'),
  ('99999999-9999-4999-8999-999999999991', 'oauth-professional-a', 'professional', 'active'),
  ('99999999-9999-4999-8999-999999999991', 'oauth-professional-b', 'professional', 'active'),
  ('99999999-9999-4999-8999-999999999991', 'oauth-assistant', 'assistant', 'active');

DO $calendar_save_tests$
DECLARE
  first_id uuid;
  second_id uuid;
  created boolean;
  remaining integer;
  audit_count integer;
  connected_count integer;
  reauthorized_count integer;
BEGIN
  IF NOT has_function_privilege('service_role', 'medora.save_calendar_connection(uuid,text,text,text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.save_calendar_connection(uuid,text,text,text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'medora.save_calendar_connection(uuid,text,text,text,text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Calendar save RPC must be callable only by server service_role';
  END IF;

  BEGIN
    PERFORM * FROM medora.save_calendar_connection(
      '99999999-9999-4999-8999-999999999991',
      'oauth-professional-a', 'oauth-assistant', 'google',
      'a@example.invalid', 'primary',
      'AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.YQ'
    );
    RAISE EXCEPTION 'Assistant saved an external calendar';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.save_calendar_connection(
      '99999999-9999-4999-8999-999999999991',
      'oauth-professional-b', 'oauth-professional-a', 'google',
      'b@example.invalid', 'primary',
      'AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.YQ'
    );
    RAISE EXCEPTION 'Professional saved another professional calendar';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  SELECT result.connection_id, result.was_created
  INTO first_id, created
  FROM medora.save_calendar_connection(
    '99999999-9999-4999-8999-999999999991',
    'oauth-professional-a', 'oauth-owner', 'google',
    'a@example.invalid', 'primary',
    'AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.YQ'
  ) AS result;
  IF first_id IS NULL OR created IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Owner could not create professional calendar connection';
  END IF;

  INSERT INTO medora.calendar_busy_slots(
    connection_id, organization_id, professional_subject,
    external_event_hash, starts_at, ends_at
  ) VALUES (
    first_id,
    '99999999-9999-4999-8999-999999999991',
    'oauth-professional-a',
    repeat('a',64), now() + interval '1 day', now() + interval '1 day 1 hour'
  );

  UPDATE medora.calendar_connections
  SET sync_cursor_ciphertext = 'encrypted-cursor', last_synced_at = now()
  WHERE id = first_id;

  SELECT result.connection_id, result.was_created
  INTO second_id, created
  FROM medora.save_calendar_connection(
    '99999999-9999-4999-8999-999999999991',
    'oauth-professional-a', 'oauth-owner', 'google',
    'new-a@example.invalid', 'primary',
    'BBBBBBBBBBBBBBBB.BBBBBBBBBBBBBBBBBBBBBB.Yg'
  ) AS result;
  IF second_id IS DISTINCT FROM first_id OR created IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Reauthorization did not update the existing calendar connection';
  END IF;

  SELECT count(*) INTO remaining FROM medora.calendar_connections
  WHERE organization_id = '99999999-9999-4999-8999-999999999991'
    AND professional_subject = 'oauth-professional-a'
    AND provider = 'google' AND external_calendar_id = 'primary';
  IF remaining <> 1 THEN RAISE EXCEPTION 'Duplicate calendar connections were created'; END IF;

  SELECT count(*) INTO remaining FROM medora.calendar_busy_slots WHERE connection_id = first_id;
  IF remaining <> 0 THEN RAISE EXCEPTION 'Reauthorization left stale external busy slots'; END IF;

  IF EXISTS (
    SELECT 1 FROM medora.calendar_connections
    WHERE id = first_id AND (sync_cursor_ciphertext IS NOT NULL OR last_synced_at IS NOT NULL
      OR status <> 'connected' OR external_account_label <> 'new-a@example.invalid')
  ) THEN
    RAISE EXCEPTION 'Reauthorization did not reset stale sync state';
  END IF;

  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = '99999999-9999-4999-8999-999999999991'
    AND resource_id = first_id
    AND action IN ('calendar_connected','calendar_reauthorized');
  SELECT count(*) INTO connected_count FROM medora.audit_events
  WHERE organization_id = '99999999-9999-4999-8999-999999999991'
    AND resource_id = first_id AND action = 'calendar_connected';
  SELECT count(*) INTO reauthorized_count FROM medora.audit_events
  WHERE organization_id = '99999999-9999-4999-8999-999999999991'
    AND resource_id = first_id AND action = 'calendar_reauthorized';
  IF audit_count <> 2 OR connected_count <> 1 OR reauthorized_count <> 1 THEN
    RAISE EXCEPTION 'Calendar connection and reauthorization audit events are not atomic';
  END IF;
END
$calendar_save_tests$;

ROLLBACK;
