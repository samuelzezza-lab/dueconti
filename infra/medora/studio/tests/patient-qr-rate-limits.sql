-- Verify fixed-window rate limits, client denial, and automatic cleanup.
BEGIN;

DO $rate_limit_tests$
DECLARE
  allowed boolean;
  can_read boolean;
  can_execute boolean;
BEGIN
  SELECT rolbypassrls INTO can_read FROM pg_roles WHERE rolname = 'service_role';
  IF can_read IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role must bypass RLS for server-only rate limiting';
  END IF;

  IF has_table_privilege('authenticated', 'medora.request_rate_limits', 'SELECT')
     OR has_table_privilege('anon', 'medora.request_rate_limits', 'SELECT')
     OR has_table_privilege('medora_app', 'medora.request_rate_limits', 'SELECT') THEN
    RAISE EXCEPTION 'Client roles must not read rate-limit keys';
  END IF;

  IF has_function_privilege('authenticated', 'medora.consume_request_rate_limit(text,text,integer,integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'medora.consume_request_rate_limit(text,text,integer,integer)', 'EXECUTE')
     OR has_function_privilege('medora_app', 'medora.consume_request_rate_limit(text,text,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Client roles must not execute the rate-limit function';
  END IF;

  SELECT medora.consume_request_rate_limit('patient_qr_claim', repeat('a',64), 60, 2) INTO allowed;
  IF allowed IS DISTINCT FROM true THEN RAISE EXCEPTION 'First request should be allowed'; END IF;
  SELECT medora.consume_request_rate_limit('patient_qr_claim', repeat('a',64), 60, 2) INTO allowed;
  IF allowed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Second request should be allowed'; END IF;
  SELECT medora.consume_request_rate_limit('patient_qr_claim', repeat('a',64), 60, 2) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN RAISE EXCEPTION 'Third request should be rate limited'; END IF;

  SELECT medora.consume_request_rate_limit('patient_qr_claim', repeat('b',64), 60, 2) INTO allowed;
  IF allowed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Rate limits must be isolated by hashed client key'; END IF;

  INSERT INTO medora.request_rate_limits(scope,key_sha256,window_started_at,request_count,updated_at)
  VALUES ('patient_qr_notice', repeat('c',64), now() - interval '3 days', 1, now() - interval '3 days');

  PERFORM medora.cleanup_expired_ephemeral_data();
  IF EXISTS (SELECT 1 FROM medora.request_rate_limits WHERE key_sha256 = repeat('c',64)) THEN
    RAISE EXCEPTION 'Expired rate-limit records must be removed by the daily cleanup';
  END IF;
END
$rate_limit_tests$;

ROLLBACK;
