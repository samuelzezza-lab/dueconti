-- Verify authenticated AI work is rate-limited with the same server-only fixed-window store.
BEGIN;

DO $ai_rate_limit_tests$
DECLARE
  allowed boolean;
  request_no integer;
BEGIN
  IF NOT has_function_privilege('service_role', 'medora.consume_request_rate_limit(text,text,integer,integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'medora.consume_request_rate_limit(text,text,integer,integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'medora.consume_request_rate_limit(text,text,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Rate-limit RPC must remain server-role only';
  END IF;

  FOR request_no IN 1..10 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_ai_task', repeat('a',64), 3600, 10
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'AI request % should be within the hourly limit', request_no;
    END IF;
  END LOOP;

  SELECT medora.consume_request_rate_limit(
    'professional_ai_task', repeat('a',64), 3600, 10
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Eleventh AI request should be rate limited';
  END IF;

  -- A separate organization-scoped HMAC key caps the combined use of all
  -- team members. The daily window must be accepted and the 501st request denied.
  FOR request_no IN 1..500 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_ai_task', repeat('c',64), 86400, 500
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Organization AI request % should be within the daily ceiling', request_no;
    END IF;
  END LOOP;

  SELECT medora.consume_request_rate_limit(
    'professional_ai_task', repeat('c',64), 86400, 500
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION '501st organization AI request should be rate limited';
  END IF;

  BEGIN
    PERFORM medora.consume_request_rate_limit(
      'professional_ai_task', repeat('d',64), 86401, 500
    );
    RAISE EXCEPTION 'A rate-limit window longer than one day was accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;

  BEGIN
    PERFORM medora.consume_request_rate_limit(
      'unknown_ai_scope', repeat('b',64), 3600, 10
    );
    RAISE EXCEPTION 'Unknown rate-limit scope was accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
END
$ai_rate_limit_tests$;

ROLLBACK;
