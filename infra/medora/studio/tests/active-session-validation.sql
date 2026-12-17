-- Verify revoked or expired Supabase Auth sessions cannot pass the server guard.
BEGIN;

DO $oauth_state_binding_column$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'medora'
      AND table_name = 'calendar_oauth_states'
      AND column_name = 'auth_session_id'
      AND data_type = 'uuid'
  ) THEN
    RAISE EXCEPTION 'Calendar OAuth state is not bound to a Supabase Auth session';
  END IF;
END
$oauth_state_binding_column$;

INSERT INTO auth.users(id, email, email_confirmed_at) VALUES
  ('12121212-1212-4212-8212-121212121212', 'session-active@example.invalid', now()),
  ('13131313-1313-4313-8313-131313131313', 'session-expired@example.invalid', now());

INSERT INTO auth.sessions(id, user_id, not_after) VALUES
  ('abababab-abab-4bab-8bab-abababababab', '12121212-1212-4212-8212-121212121212', NULL),
  ('cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd', '13131313-1313-4313-8313-131313131313', now() - interval '1 minute');

DO $session_grants$
BEGIN
  IF has_function_privilege('anon', 'medora.is_active_auth_session(uuid,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.is_active_auth_session(uuid,uuid)', 'EXECUTE')
     OR has_function_privilege('medora_app', 'medora.is_active_auth_session(uuid,uuid)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'medora.is_active_auth_session(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Session validation RPC grants are not least-privilege';
  END IF;
END
$session_grants$;

SET LOCAL ROLE service_role;
DO $session_checks$
BEGIN
  IF NOT medora.is_active_auth_session(
    '12121212-1212-4212-8212-121212121212',
    'abababab-abab-4bab-8bab-abababababab'
  ) THEN
    RAISE EXCEPTION 'An active session was rejected';
  END IF;

  IF medora.is_active_auth_session(
    '13131313-1313-4313-8313-131313131313',
    'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd'
  ) THEN
    RAISE EXCEPTION 'An expired session was accepted';
  END IF;

  IF medora.is_active_auth_session(
    '13131313-1313-4313-8313-131313131313',
    'abababab-abab-4bab-8bab-abababababab'
  ) THEN
    RAISE EXCEPTION 'A session belonging to another user was accepted';
  END IF;

  IF medora.is_active_auth_session(
    '12121212-1212-4212-8212-121212121212',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ) THEN
    RAISE EXCEPTION 'A missing/revoked session was accepted';
  END IF;
END
$session_checks$;

RESET ROLE;
ROLLBACK;
