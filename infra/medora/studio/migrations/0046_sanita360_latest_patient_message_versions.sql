-- Return only the latest approved patient message per document and language.
-- This avoids truncating the QR creation catalogue when version history grows.
BEGIN;

CREATE OR REPLACE FUNCTION medora.list_latest_patient_message_versions(
  p_organization_id uuid,
  p_document_ids uuid[]
)
RETURNS TABLE (
  id uuid,
  document_id uuid,
  language text,
  version_number integer,
  approved_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, medora
AS $function$
BEGIN
  IF p_organization_id IS NULL
     OR p_document_ids IS NULL
     OR cardinality(p_document_ids) NOT BETWEEN 1 AND 100
     OR array_position(p_document_ids, NULL) IS NOT NULL THEN
    RAISE EXCEPTION 'Parametri elenco versioni non validi.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
    SELECT DISTINCT ON (version.document_id, version.language)
      version.id,
      version.document_id,
      version.language,
      version.version_number,
      version.approved_at
    FROM medora.patient_message_versions AS version
    WHERE version.organization_id = p_organization_id
      AND version.document_id = ANY(p_document_ids)
    ORDER BY version.document_id, version.language, version.version_number DESC;
END;
$function$;

-- SECURITY INVOKER requires the service role to read the underlying approved-version rows.
GRANT SELECT ON medora.patient_message_versions TO service_role;

REVOKE ALL ON FUNCTION medora.list_latest_patient_message_versions(uuid, uuid[])
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.list_latest_patient_message_versions(uuid, uuid[])
  TO service_role;

COMMIT;
