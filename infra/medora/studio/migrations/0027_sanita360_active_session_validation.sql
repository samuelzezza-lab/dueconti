-- Sensitive server routes must reject Supabase JWTs whose Auth session was revoked.
-- Supabase access tokens carry session_id; sign-out removes the corresponding auth.sessions row.
BEGIN;

CREATE OR REPLACE FUNCTION medora.is_active_auth_session(
  p_user_id uuid,
  p_session_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $function$
  SELECT p_user_id IS NOT NULL
    AND p_session_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM auth.sessions AS session
      WHERE session.id = p_session_id
        AND session.user_id = p_user_id
        AND (session.not_after IS NULL OR session.not_after > statement_timestamp())
    );
$function$;

REVOKE ALL ON FUNCTION medora.is_active_auth_session(uuid, uuid)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.is_active_auth_session(uuid, uuid)
  TO service_role;

COMMIT;
