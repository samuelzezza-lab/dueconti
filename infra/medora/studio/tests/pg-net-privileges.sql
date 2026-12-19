-- Sanità360 has no dependency on pg_net: the extension and its HTTP schema
-- must remain absent from the healthcare application database.
BEGIN;

DO $pg_net_absence_checks$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    RAISE EXCEPTION 'pg_net must not be installed in the Sanità360 database';
  END IF;

  IF to_regnamespace('net') IS NOT NULL THEN
    RAISE EXCEPTION 'The pg_net schema must not exist in the Sanità360 database';
  END IF;
END
$pg_net_absence_checks$;

ROLLBACK;
