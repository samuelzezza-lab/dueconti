-- Verify extracted clinical-text reads have an independent hourly budget.
BEGIN;

DO $document_read_rate_limit_tests$
DECLARE
  allowed boolean;
  request_no integer;
BEGIN
  FOR request_no IN 1..120 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_document_read', repeat('a',64), 3600, 120
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Document text read % should be within the hourly limit', request_no;
    END IF;
  END LOOP;

  SELECT medora.consume_request_rate_limit(
    'professional_document_read', repeat('a',64), 3600, 120
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION '121st document text read should be rate limited';
  END IF;

  SELECT medora.consume_request_rate_limit(
    'professional_document_read', repeat('b',64), 3600, 120
  ) INTO allowed;
  IF allowed IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'A different professional must have an independent read budget';
  END IF;
END
$document_read_rate_limit_tests$;

ROLLBACK;
