-- Automatically purge expired short-lived QR and calendar OAuth state.
-- This does not choose a retention period for clinical documents or audit records.
BEGIN;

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

  RETURN NEXT;
END;
$function$;

REVOKE ALL ON FUNCTION medora.cleanup_expired_ephemeral_data()
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.cleanup_expired_ephemeral_data()
  TO service_role;

-- Supabase provides pg_cron on both Sanità360 environments. Keep this guarded
-- so the same migration remains testable in plain PostgreSQL CI.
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
