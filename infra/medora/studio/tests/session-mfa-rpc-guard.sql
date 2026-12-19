-- Verify direct browser RPCs reject revoked sessions and enforce tenant MFA.
BEGIN;

INSERT INTO auth.users(id, email, email_confirmed_at) VALUES
  ('21212121-2121-4212-8212-212121212121', 'rpc-session@example.invalid', now());

INSERT INTO auth.sessions(id, user_id, not_after) VALUES
  ('abababab-abab-4bab-8bab-abababababab', '21212121-2121-4212-8212-212121212121', NULL),
  ('cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd', '21212121-2121-4212-8212-212121212121', now() - interval '1 minute');

INSERT INTO medora.organizations(id, display_name, access_scope, mfa_required, sector_id) VALUES
  ('31313131-3131-4313-8313-313131313131', 'RPC session organization', 'organization', false, 'health'),
  ('41414141-4141-4414-8414-414141414141', 'RPC session MFA organization', 'organization', true, 'health'),
  ('51515151-5151-4515-8515-515151515151', 'RPC session department organization', 'department', true, 'health');

INSERT INTO medora.memberships(organization_id, user_subject, role, status) VALUES
  ('31313131-3131-4313-8313-313131313131', '21212121-2121-4212-8212-212121212121', 'owner', 'active'),
  ('41414141-4141-4414-8414-414141414141', '21212121-2121-4212-8212-212121212121', 'owner', 'active'),
  ('51515151-5151-4515-8515-515151515151', '21212121-2121-4212-8212-212121212121', 'owner', 'active');

SELECT set_config('request.jwt.claims',
  '{"sub":"21212121-2121-4212-8212-212121212121","session_id":"abababab-abab-4bab-8bab-abababababab","aal":"aal1"}', true);
SELECT set_config('request.jwt.claim.sub', '21212121-2121-4212-8212-212121212121', true);

SET LOCAL ROLE postgres;
DO $aal1_checks$
BEGIN
  IF NOT medora.current_session_is_valid('31313131-3131-4313-8313-313131313131') THEN
    RAISE EXCEPTION 'AAL1 active session should be valid for an organization-wide tenant';
  END IF;
  IF medora.current_session_is_valid('41414141-4141-4414-8414-414141414141') THEN
    RAISE EXCEPTION 'AAL1 must not access an MFA-required tenant';
  END IF;
  IF medora.current_session_is_valid('51515151-5151-4515-8515-515151515151') THEN
    RAISE EXCEPTION 'AAL1 must not access a department-scoped tenant';
  END IF;
  IF has_function_privilege('authenticated', 'medora.current_session_is_valid(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'The internal session guard must not be callable directly by browser roles';
  END IF;
END
$aal1_checks$;
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $aal1_rpc_checks$
BEGIN
  IF (SELECT count(*) FROM medora.list_my_studios()) <> 1 THEN
    RAISE EXCEPTION 'AAL1 should only list the organization-wide studio';
  END IF;
  IF medora.has_resource_department_access('51515151-5151-4515-8515-515151515151', NULL) THEN
    RAISE EXCEPTION 'AAL1 unexpectedly passed the department RLS boundary';
  END IF;
  BEGIN
    PERFORM * FROM medora.list_my_appointments(
      '51515151-5151-4515-8515-515151515151',
      now(),
      now() + interval '1 day'
    );
    RAISE EXCEPTION 'AAL1 unexpectedly called the department-scoped appointment RPC';
  EXCEPTION WHEN SQLSTATE '28000' THEN
    NULL;
  END;
END
$aal1_rpc_checks$;
RESET ROLE;

SELECT set_config('request.jwt.claims',
  '{"sub":"21212121-2121-4212-8212-212121212121","session_id":"abababab-abab-4bab-8bab-abababababab","aal":"aal2"}', true);
SET LOCAL ROLE postgres;
DO $aal2_checks$
BEGIN
  IF NOT medora.current_session_is_valid('41414141-4141-4414-8414-414141414141')
     OR NOT medora.current_session_is_valid('51515151-5151-4515-8515-515151515151') THEN
    RAISE EXCEPTION 'AAL2 active session should satisfy tenant MFA requirements';
  END IF;
END
$aal2_checks$;
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $aal2_rpc_checks$
BEGIN
  IF (SELECT count(*) FROM medora.list_my_studios()) <> 3 THEN
    RAISE EXCEPTION 'AAL2 should list all active studios';
  END IF;
  IF NOT medora.has_resource_department_access('51515151-5151-4515-8515-515151515151', NULL) THEN
    RAISE EXCEPTION 'AAL2 active owner should pass the department RLS boundary';
  END IF;
END
$aal2_rpc_checks$;
RESET ROLE;

SELECT set_config('request.jwt.claims',
  '{"sub":"21212121-2121-4212-8212-212121212121","session_id":"cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd","aal":"aal2"}', true);
SET LOCAL ROLE postgres;
DO $expired_checks$
BEGIN
  IF medora.current_session_is_valid('31313131-3131-4313-8313-313131313131') THEN
    RAISE EXCEPTION 'Expired Supabase session was accepted';
  END IF;
END
$expired_checks$;
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $expired_rpc_checks$
BEGIN
  IF (SELECT count(*) FROM medora.list_my_studios()) <> 0 THEN
    RAISE EXCEPTION 'Browser RPC returned studios for an expired session';
  END IF;
END
$expired_rpc_checks$;
RESET ROLE;



-- Direct browser-callable agenda RPCs must enforce department scope even though
-- SECURITY DEFINER execution bypasses ordinary table RLS.
INSERT INTO auth.users(id, email, email_confirmed_at) VALUES
  ('61616161-6161-4616-8616-616161616161', 'department-a@example.invalid', now()),
  ('71717171-7171-4717-8717-717171717171', 'department-b@example.invalid', now()),
  ('83838383-8383-4838-8383-838383838383', 'department-assistant@example.invalid', now());

INSERT INTO auth.sessions(id, user_id, not_after) VALUES
  ('d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1', '61616161-6161-4616-8616-616161616161', NULL),
  ('e2e2e2e2-e2e2-42e2-82e2-e2e2e2e2e2e2', '71717171-7171-4717-8717-717171717171', NULL),
  ('f3f3f3f3-f3f3-43f3-83f3-f3f3f3f3f3f3', '83838383-8383-4838-8383-838383838383', NULL);

INSERT INTO medora.memberships(organization_id, user_subject, role, status) VALUES
  ('51515151-5151-4515-8515-515151515151', '61616161-6161-4616-8616-616161616161', 'professional', 'active'),
  ('51515151-5151-4515-8515-515151515151', '71717171-7171-4717-8717-717171717171', 'professional', 'active'),
  ('51515151-5151-4515-8515-515151515151', '83838383-8383-4838-8383-838383838383', 'assistant', 'active');

SELECT set_config('medora.user_subject', '21212121-2121-4212-8212-212121212121', true);

INSERT INTO medora.organization_units(id, organization_id, name, unit_code) VALUES
  ('61616161-6161-4616-8616-616161616160', '51515151-5151-4515-8515-515151515151', 'Department A', 'DEPT-A'),
  ('71717171-7171-4717-8717-717171717170', '51515151-5151-4515-8515-515151515151', 'Department B', 'DEPT-B');

INSERT INTO medora.membership_units(organization_id, department_id, user_subject) VALUES
  ('51515151-5151-4515-8515-515151515151', '61616161-6161-4616-8616-616161616160', '61616161-6161-4616-8616-616161616161'),
  ('51515151-5151-4515-8515-515151515151', '71717171-7171-4717-8717-717171717170', '71717171-7171-4717-8717-717171717171'),
  ('51515151-5151-4515-8515-515151515151', '61616161-6161-4616-8616-616161616160', '83838383-8383-4838-8383-838383838383');

INSERT INTO medora.appointments(
  id, organization_id, department_id, created_by, assigned_to,
  starts_at, ends_at, status, appointment_type
) VALUES
  ('81818181-8181-4818-8818-818181818181',
   '51515151-5151-4515-8515-515151515151',
   '61616161-6161-4616-8616-616161616160',
   '61616161-6161-4616-8616-616161616161',
   '61616161-6161-4616-8616-616161616161',
   now() + interval '1 day', now() + interval '1 day 30 minutes', 'scheduled', 'Visita'),
  ('92929292-9292-4929-8929-929292929292',
   '51515151-5151-4515-8515-515151515151',
   '71717171-7171-4717-8717-717171717170',
   '71717171-7171-4717-8717-717171717171',
   '71717171-7171-4717-8717-717171717171',
   now() + interval '1 day', now() + interval '1 day 30 minutes', 'scheduled', 'Visita');

SELECT set_config('request.jwt.claims',
  '{"sub":"61616161-6161-4616-8616-616161616161","session_id":"d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1","aal":"aal2"}', true);
SELECT set_config('request.jwt.claim.sub', '61616161-6161-4616-8616-616161616161', true);
SET LOCAL ROLE authenticated;

DO $department_professional_rpc_checks$
DECLARE
  v_count integer;
  v_created_id uuid;
  v_cross_department_cancelled boolean;
BEGIN
  SELECT count(*) INTO v_count
  FROM medora.list_my_appointments(
    '51515151-5151-4515-8515-515151515151', now(), now() + interval '30 days'
  );
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'Professional must list only the appointment in their assigned department; got %', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM medora.list_my_studio_professionals('51515151-5151-4515-8515-515151515151');
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'Professional roster must not expose members of another department; got %', v_count;
  END IF;

  BEGIN
    v_cross_department_cancelled := medora.cancel_my_appointment(
      '51515151-5151-4515-8515-515151515151',
      '92929292-9292-4929-8929-929292929292'
    );
    IF v_cross_department_cancelled THEN
      RAISE EXCEPTION 'Professional unexpectedly cancelled another department appointment';
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.update_my_appointment(
      '51515151-5151-4515-8515-515151515151',
      '92929292-9292-4929-8929-929292929292',
      'Controllo', now() + interval '4 days',
      now() + interval '4 days 30 minutes',
      '61616161-6161-4616-8616-616161616161'
    );
    RAISE EXCEPTION 'Professional unexpectedly updated another department appointment';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM medora.create_my_appointment(
      '51515151-5151-4515-8515-515151515151',
      'Visita', now() + interval '5 days',
      now() + interval '5 days 30 minutes',
      '71717171-7171-4717-8717-717171717171'
    );
    RAISE EXCEPTION 'Professional unexpectedly created an appointment for another department';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  SELECT id INTO v_created_id
  FROM medora.create_my_appointment(
    '51515151-5151-4515-8515-515151515151',
    'Visita', now() + interval '6 days',
    now() + interval '6 days 30 minutes',
    '61616161-6161-4616-8616-616161616161'
  );
  PERFORM set_config('test.created_department_appointment_id', v_created_id::text, true);

  PERFORM * FROM medora.update_my_appointment(
    '51515151-5151-4515-8515-515151515151',
    '81818181-8181-4818-8818-818181818181',
    'Controllo', now() + interval '7 days',
    now() + interval '7 days 30 minutes',
    '61616161-6161-4616-8616-616161616161'
  );
  IF NOT medora.cancel_my_appointment(
    '51515151-5151-4515-8515-515151515151', v_created_id
  ) THEN
    RAISE EXCEPTION 'Professional could not cancel an appointment in their assigned department';
  END IF;
END
$department_professional_rpc_checks$;
RESET ROLE;

DO $cross_department_cancel_state$
DECLARE
  v_created_id uuid := current_setting('test.created_department_appointment_id')::uuid;
  v_actual_department uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM medora.appointments
    WHERE id = '92929292-9292-4929-8929-929292929292'
      AND status = 'scheduled'
  ) THEN
    RAISE EXCEPTION 'Cross-department cancellation changed the protected appointment';
  END IF;
  SELECT department_id INTO v_actual_department
  FROM medora.appointments WHERE id = v_created_id;
  IF v_actual_department IS DISTINCT FROM '61616161-6161-4616-8616-616161616160'::uuid THEN
    RAISE EXCEPTION 'Created appointment department mismatch: id %, actual %, expected %',
      v_created_id, v_actual_department, '61616161-6161-4616-8616-616161616160';
  END IF;
END
$cross_department_cancel_state$;

SELECT set_config('request.jwt.claims',
  '{"sub":"83838383-8383-4838-8383-838383838383","session_id":"f3f3f3f3-f3f3-43f3-83f3-f3f3f3f3f3f3","aal":"aal2"}', true);
SELECT set_config('request.jwt.claim.sub', '83838383-8383-4838-8383-838383838383', true);
SET LOCAL ROLE authenticated;

DO $department_assistant_roster_checks$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM medora.list_my_studio_professionals('51515151-5151-4515-8515-515151515151');
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'Assistant roster must include only the assistant and professionals sharing its department; got %', v_count;
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.list_my_studio_professionals('51515151-5151-4515-8515-515151515151')
    WHERE user_subject = '71717171-7171-4717-8717-717171717171'
  ) THEN
    RAISE EXCEPTION 'Assistant roster exposed a professional from another department';
  END IF;

  SELECT count(*) INTO v_count
  FROM medora.list_my_appointments(
    '51515151-5151-4515-8515-515151515151', now(), now() + interval '30 days'
  );
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'Assistant must see appointments only in its assigned department; got %', v_count;
  END IF;
END
$department_assistant_roster_checks$;
RESET ROLE;

ROLLBACK;
