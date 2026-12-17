-- Verify calendar disconnection is role-scoped and atomic with audit.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('88888888-8888-4888-8888-888888888881', 'Studio Calendari');

INSERT INTO medora.memberships(organization_id, user_subject, role, status)
VALUES
  ('88888888-8888-4888-8888-888888888881', 'calendar-owner', 'owner', 'active'),
  ('88888888-8888-4888-8888-888888888881', 'calendar-professional-a', 'professional', 'active'),
  ('88888888-8888-4888-8888-888888888881', 'calendar-professional-b', 'professional', 'active'),
  ('88888888-8888-4888-8888-888888888881', 'calendar-assistant', 'assistant', 'active');

INSERT INTO medora.calendar_connections(
  id, organization_id, professional_subject, connected_by, provider,
  external_account_label, external_calendar_id, credential_ciphertext, status
) VALUES
  ('88888888-8888-4888-8888-888888888882',
   '88888888-8888-4888-8888-888888888881',
   'calendar-professional-a', 'calendar-professional-a', 'google',
   'a@example.invalid', 'primary', 'encrypted-test-value', 'connected'),
  ('88888888-8888-4888-8888-888888888883',
   '88888888-8888-4888-8888-888888888881',
   'calendar-professional-b', 'calendar-professional-b', 'microsoft',
   'b@example.invalid', 'calendar', 'encrypted-test-value', 'connected');

INSERT INTO medora.calendar_busy_slots(
  id, connection_id, organization_id, professional_subject,
  external_event_hash, starts_at, ends_at
) VALUES (
  '88888888-8888-4888-8888-888888888884',
  '88888888-8888-4888-8888-888888888882',
  '88888888-8888-4888-8888-888888888881',
  'calendar-professional-a', repeat('a',64), now() + interval '1 day', now() + interval '1 day 1 hour'
);

DO $calendar_disconnect_tests$
DECLARE
  changed boolean;
  remaining integer;
  audit_count integer;
BEGIN
  IF NOT has_function_privilege('service_role', 'medora.disconnect_calendar_connection(uuid,uuid,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.disconnect_calendar_connection(uuid,uuid,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'medora.disconnect_calendar_connection(uuid,uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Calendar disconnection RPC must be server-role only';
  END IF;

  BEGIN
    PERFORM * FROM medora.disconnect_calendar_connection(
      '88888888-8888-4888-8888-888888888881',
      '88888888-8888-4888-8888-888888888883',
      'calendar-professional-a'
    );
    RAISE EXCEPTION 'Professional disconnected another professional calendar';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM * FROM medora.disconnect_calendar_connection(
      '88888888-8888-4888-8888-888888888881',
      '88888888-8888-4888-8888-888888888882',
      'calendar-assistant'
    );
    RAISE EXCEPTION 'Assistant disconnected a calendar';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  SELECT disconnected INTO changed
  FROM medora.disconnect_calendar_connection(
    '88888888-8888-4888-8888-888888888881',
    '88888888-8888-4888-8888-888888888882',
    'calendar-owner'
  );
  IF changed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Owner calendar disconnection failed'; END IF;

  SELECT count(*) INTO remaining FROM medora.calendar_connections
  WHERE id = '88888888-8888-4888-8888-888888888882';
  IF remaining <> 0 THEN RAISE EXCEPTION 'Disconnected calendar row remains'; END IF;

  SELECT count(*) INTO remaining FROM medora.calendar_busy_slots
  WHERE connection_id = '88888888-8888-4888-8888-888888888882';
  IF remaining <> 0 THEN RAISE EXCEPTION 'Busy slots were not removed with disconnected calendar'; END IF;

  SELECT count(*) INTO audit_count FROM medora.audit_events
  WHERE organization_id = '88888888-8888-4888-8888-888888888881'
    AND action = 'calendar_disconnected'
    AND resource_id = '88888888-8888-4888-8888-888888888882';
  IF audit_count <> 1 THEN RAISE EXCEPTION 'Calendar disconnection audit missing or duplicated'; END IF;
END
$calendar_disconnect_tests$;

ROLLBACK;
