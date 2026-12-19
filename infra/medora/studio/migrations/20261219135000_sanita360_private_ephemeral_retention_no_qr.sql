-- Retain only short-lived calendar OAuth state and request-budget metadata.
-- Patient QR has been retired; no QR tokens or patient sessions are stored.
BEGIN;

DROP FUNCTION IF EXISTS medora.cleanup_expired_ephemeral_data();

CREATE OR REPLACE FUNCTION medora.cleanup_expired_ephemeral_data()
RETURNS TABLE(deleted_oauth_states bigint, deleted_rate_limits bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
BEGIN
  DELETE FROM medora.calendar_oauth_states
  WHERE expires_at < statement_timestamp() - interval '24 hours';
  GET DIAGNOSTICS deleted_oauth_states = ROW_COUNT;

  DELETE FROM medora.request_rate_limits
  WHERE updated_at < statement_timestamp() - interval '48 hours';
  GET DIAGNOSTICS deleted_rate_limits = ROW_COUNT;

  RETURN NEXT;
END;
$function$;

REVOKE ALL ON FUNCTION medora.cleanup_expired_ephemeral_data()
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.cleanup_expired_ephemeral_data()
  TO service_role;

DO $schedule$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND to_regnamespace('cron') IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sanita360_ephemeral_cleanup') THEN
      PERFORM cron.unschedule('sanita360_ephemeral_cleanup');
    END IF;
    PERFORM cron.schedule(
      'sanita360_ephemeral_cleanup',
      '30 3 * * *',
      'SELECT medora.cleanup_expired_ephemeral_data();'
    );
  END IF;
END;
$schedule$;

COMMIT;