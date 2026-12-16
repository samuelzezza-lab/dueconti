-- Private quarantine bucket for newly uploaded Sanità360 documents.
-- Objects are never exposed to anon/authenticated users. Only the server-side
-- service role may write/read these objects before a clean ClamAV verdict.
BEGIN;

DO $quarantine_bucket$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    EXECUTE $bucket$
      INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      VALUES (
        'sanita360-document-quarantine',
        'sanita360-document-quarantine',
        false,
        15728640,
        ARRAY[
          'application/pdf','text/plain','application/rtf',
          'image/jpeg','image/png','image/webp','image/heic',
          'image/heif','image/avif','image/tiff'
        ]::text[]
      )
      ON CONFLICT (id) DO UPDATE
      SET public = false,
          file_size_limit = EXCLUDED.file_size_limit,
          allowed_mime_types = EXCLUDED.allowed_mime_types
    $bucket$;
  END IF;
END
$quarantine_bucket$;

COMMIT;
