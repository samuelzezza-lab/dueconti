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

ROLLBACK;
