-- Allow the trusted server-side database role to execute the quote version trigger.
BEGIN;
GRANT EXECUTE ON FUNCTION medora.capture_professional_quote_version() TO service_role;
COMMIT;
