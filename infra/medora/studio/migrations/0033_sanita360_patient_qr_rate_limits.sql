-- Server-only atomic fixed-window rate limits for public patient QR endpoints.
BEGIN;

CREATE TABLE medora.request_rate_limits (
  scope text NOT NULL CHECK (scope IN ('patient_qr_notice','patient_qr_claim','patient_qr_message','professional_qr_create')),
  key_sha256 text NOT NULL CHECK (key_sha256 ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count >= 1),
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (scope, key_sha256)
);

CREATE INDEX request_rate_limits_updated_idx
  ON medora.request_rate_limits(updated_at);

ALTER TABLE medora.request_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.request_rate_limits FORCE ROW LEVEL SECURITY;
CREATE POLICY request_rate_limits_deny_client_access
  ON medora.request_rate_limits FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

REVOKE ALL ON medora.request_rate_limits FROM PUBLIC, anon, authenticated, medora_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON medora.request_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION medora.consume_request_rate_limit(
  p_scope text,
  p_key_sha256 text,
  p_window_seconds integer,
  p_limit integer
)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_count integer;
  v_now timestamptz := statement_timestamp();
BEGIN
  IF p_scope NOT IN ('patient_qr_notice','patient_qr_claim','patient_qr_message','professional_qr_create')
     OR p_key_sha256 IS NULL OR p_key_sha256 !~ '^[a-f0-9]{64}$'
     OR p_window_seconds NOT BETWEEN 1 AND 3600
     OR p_limit NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'Parametri di rate limit non validi.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO medora.request_rate_limits AS current_limit(
    scope, key_sha256, window_started_at, request_count, updated_at
  ) VALUES (
    p_scope, p_key_sha256, v_now, 1, v_now
  )
  ON CONFLICT (scope, key_sha256) DO UPDATE SET
    window_started_at = CASE
      WHEN current_limit.window_started_at + make_interval(secs => p_window_seconds) <= v_now
      THEN v_now ELSE current_limit.window_started_at END,
    request_count = CASE
      WHEN current_limit.window_started_at + make_interval(secs => p_window_seconds) <= v_now
      THEN 1 ELSE current_limit.request_count + 1 END,
    updated_at = v_now
  RETURNING request_count INTO v_count;

  RETURN v_count <= p_limit;
END;
$function$;

REVOKE ALL ON FUNCTION medora.consume_request_rate_limit(text, text, integer, integer)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.consume_request_rate_limit(text, text, integer, integer)
  TO service_role;

-- Extend the existing daily ephemeral cleanup without changing its public result shape.
CREATE OR REPLACE FUNCTION medora.cleanup_expired_ephemeral_data()
RETURNS TABLE(deleted_oauth_states bigint, deleted_qr_shares bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
BEGIN
  DELETE FROM medora.calendar_oauth_states
  WHERE expires_at < statement_timestamp() - interval '24 hours';
  GET DIAGNOSTICS deleted_oauth_states = ROW_COUNT;

  DELETE FROM medora.qr_shares
  WHERE expires_at < statement_timestamp() - interval '30 days'
    AND (patient_session_expires_at IS NULL OR patient_session_expires_at < statement_timestamp());
  GET DIAGNOSTICS deleted_qr_shares = ROW_COUNT;

  DELETE FROM medora.request_rate_limits
  WHERE updated_at < statement_timestamp() - interval '48 hours';

  RETURN NEXT;
END;
$function$;

REVOKE ALL ON FUNCTION medora.cleanup_expired_ephemeral_data()
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.cleanup_expired_ephemeral_data()
  TO service_role;

COMMIT;
