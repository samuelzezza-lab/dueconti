-- Stop scheduled workers belonging to the retired application tables.
-- The migration is a no-op on providers without pg_cron or on projects without
-- those legacy jobs.
DO $$
DECLARE r record;
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    FOR r IN
      SELECT jobid FROM cron.job
      WHERE jobname IN (
        'portale-engine-every-five-minutes',
        'portale-engine-daily-cleanup',
        'portale-engine-push-every-minute',
        'portale-booking-zero-retention-cleanup',
        'portale-booking-worker-every-minute'
      )
    LOOP
      PERFORM cron.unschedule(r.jobid);
    END LOOP;
  END IF;
END $$;
