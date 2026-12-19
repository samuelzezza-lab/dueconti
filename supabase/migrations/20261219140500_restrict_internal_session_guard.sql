-- Internal session validation is called by SECURITY DEFINER RPCs only.
-- Clients must not be able to query it for arbitrary organization identifiers.
REVOKE ALL ON FUNCTION medora.current_session_is_valid(uuid)
  FROM PUBLIC, anon, authenticated, medora_app, service_role;