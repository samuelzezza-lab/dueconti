-- Verify document and voice endpoints have independent server-side resource budgets.
BEGIN;

DO $resource_rate_limit_tests$
DECLARE
  allowed boolean;
  request_no integer;
BEGIN
  FOR request_no IN 1..10 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_document_upload', repeat('c',64), 3600, 10
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Document upload % should be within the hourly limit', request_no;
    END IF;
  END LOOP;
  SELECT medora.consume_request_rate_limit(
    'professional_document_upload', repeat('c',64), 3600, 10
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Eleventh document upload should be rate limited';
  END IF;

  FOR request_no IN 1..5 LOOP
    SELECT medora.consume_request_rate_limit(
      'professional_voice_transcribe', repeat('d',64), 3600, 5
    ) INTO allowed;
    IF allowed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Voice transcription % should be within the hourly limit', request_no;
    END IF;
  END LOOP;
  SELECT medora.consume_request_rate_limit(
    'professional_voice_transcribe', repeat('d',64), 3600, 5
  ) INTO allowed;
  IF allowed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Sixth voice transcription should be rate limited';
  END IF;
END
$resource_rate_limit_tests$;

ROLLBACK;
