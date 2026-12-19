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

  -- The dedicated document-read scope must not regress the AI's daily window.
  FOR request_no IN 1..500 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_ai_task', repeat('c',64), 86400, 500
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'AI daily request % should remain within the 24-hour ceiling', request_no;
    END IF;
  END LOOP;
  SELECT medora.consume_request_rate_limit(
    'professional_ai_task', repeat('c',64), 86400, 500
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'AI 501st daily request should remain rate limited';
  END IF;
END
$document_read_rate_limit_tests$;

ROLLBACK;
