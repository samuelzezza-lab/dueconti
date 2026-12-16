-- Isolate legacy application tables from the Sanità360 public API.
-- Data is preserved in a private archive schema; no legacy rows are exposed
-- through the public Data API. This migration is safe when no matching tables exist.
BEGIN;
CREATE SCHEMA IF NOT EXISTS legacy_archive_20261216;
REVOKE ALL ON SCHEMA legacy_archive_20261216 FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA legacy_archive_20261216 FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA legacy_archive_20261216 FROM PUBLIC;
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname='public'
      AND (
        tablename LIKE 'operator\_%' ESCAPE '\'
        OR tablename LIKE 'pi\_%' ESCAPE '\'
        OR tablename LIKE 'booking\_%' ESCAPE '\'
        OR tablename='consent_logs'
      )
    ORDER BY tablename
  LOOP
    EXECUTE format('ALTER TABLE public.%I SET SCHEMA legacy_archive_20261216', r.tablename);
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
    EXECUTE 'REVOKE ALL ON SCHEMA legacy_archive_20261216 FROM anon';
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA legacy_archive_20261216 FROM anon';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA legacy_archive_20261216 FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
    EXECUTE 'REVOKE ALL ON SCHEMA legacy_archive_20261216 FROM authenticated';
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA legacy_archive_20261216 FROM authenticated';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA legacy_archive_20261216 FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'REVOKE ALL ON SCHEMA legacy_archive_20261216 FROM service_role';
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA legacy_archive_20261216 FROM service_role';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA legacy_archive_20261216 FROM service_role';
  END IF;
END $$;

-- Configure the private upload bucket when running inside Supabase. Plain
-- PostgreSQL CI does not have the Storage schema, so it safely skips this part.
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    EXECUTE $bucket$
      INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      VALUES (
        'sanita360-private-documents',
        'sanita360-private-documents',
        false,
        15728640,
        ARRAY['application/pdf','text/plain','application/rtf','image/jpeg','image/png','image/webp','image/heic','image/heif','image/avif','image/tiff']::text[]
      )
      ON CONFLICT (id) DO UPDATE
      SET public=false,
          file_size_limit=EXCLUDED.file_size_limit,
          allowed_mime_types=EXCLUDED.allowed_mime_types
    $bucket$;
  END IF;
END $$;
COMMIT;
