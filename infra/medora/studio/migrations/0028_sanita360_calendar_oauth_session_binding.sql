-- Bind an OAuth calendar handshake to the initiating Supabase Auth session.
-- A callback cannot persist provider credentials after the initiating session is revoked.
BEGIN;

ALTER TABLE medora.calendar_oauth_states
  ADD COLUMN auth_session_id uuid;

COMMENT ON COLUMN medora.calendar_oauth_states.auth_session_id IS
  'Supabase Auth session id that initiated this OAuth flow; callback must still be active.';

COMMIT;
