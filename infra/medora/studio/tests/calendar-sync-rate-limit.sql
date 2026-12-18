-- Verify calendar provider sync has a bounded server-side budget.
BEGIN;

DO $calendar_rate_limit_tests$
DECLARE
  allowed boolean;
  request_no integer;
BEGIN
  FOR request_no IN 1..20 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_calendar_sync', repeat('e',64), 3600, 20
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Calendar sync % should be within the hourly limit', request_no;
    END IF;
  END LOOP;
  SELECT medora.consume_request_rate_limit(
    'professional_calendar_sync', repeat('e',64), 3600, 20
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Twenty-first calendar sync should be rate limited';
  END IF;
  FOR request_no IN 1..20 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_calendar_event_sync', repeat('f',64), 3600, 20
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Calendar event sync % should be within the hourly limit', request_no;
    END IF;
  END LOOP;
  SELECT medora.consume_request_rate_limit(
    'professional_calendar_event_sync', repeat('f',64), 3600, 20
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Twenty-first calendar event sync should be rate limited';
  END IF;
END
$calendar_rate_limit_tests$;

ROLLBACK;
