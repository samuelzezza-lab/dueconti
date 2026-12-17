-- Create an immutable, clinician-approved patient message version.
-- The server verifies the Supabase JWT and tenant membership before calling this
-- SECURITY INVOKER RPC with the service_role key. The function independently
-- rechecks the active membership, clinician role, source document and object key.
BEGIN;

GRANT SELECT ON medora.memberships, medora.documents TO service_role;
GRANT INSERT ON medora.patient_message_versions TO service_role;
GRANT INSERT ON medora.audit_events TO service_role;
GRANT USAGE ON SEQUENCE medora.audit_events_id_seq TO service_role;

CREATE OR REPLACE FUNCTION medora.create_patient_message_version(
  p_organization_id uuid,
  p_document_id uuid,
  p_language text,
  p_content_object_key text,
  p_content_sha256 text,
  p_approved_by text
)
RETURNS TABLE (
  id uuid,
  version_number integer,
  approved_at timestamptz
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  selected_role text;
  locked_document uuid;
  next_version integer;
  approval_time timestamptz := clock_timestamp();
BEGIN
  IF p_language IS NULL OR p_content_sha256 IS NULL OR p_language NOT IN (
    'it','en','fr','es','de','pt','ro','sq','ar','zh','ru','uk','pl','bn',
    'hi','ur','pa','tr','nl','el','sr','hr','bg','hu','cs','sk','sv','ja','tl','fa'
  ) OR p_content_sha256 !~ '^[a-f0-9]{64}$'
    OR p_approved_by IS NULL OR length(p_approved_by) NOT BETWEEN 1 AND 255
    OR p_content_object_key IS NULL OR length(p_content_object_key) > 512 THEN
    RAISE EXCEPTION 'Dati della versione paziente non validi' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO selected_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_approved_by
    AND membership.status = 'active';

  IF selected_role IS NULL OR selected_role NOT IN ('owner','admin','professional') THEN
    RAISE EXCEPTION 'Solo un professionista attivo può approvare una versione paziente'
      USING ERRCODE = '42501';
  END IF;

  SELECT document.id INTO locked_document
  FROM medora.documents AS document
  WHERE document.organization_id = p_organization_id
    AND document.id = p_document_id
    AND document.scan_status = 'clean'
  FOR UPDATE;

  IF locked_document IS NULL THEN
    RAISE EXCEPTION 'Documento non trovato o non verificato dall’antivirus'
      USING ERRCODE = '42501';
  END IF;

  IF p_content_object_key NOT LIKE
    p_organization_id::text || '/' || p_document_id::text || '/patient-messages/' || p_language || '/%'
    OR right(p_content_object_key, 4) <> '.txt' THEN
    RAISE EXCEPTION 'Percorso della versione paziente non valido' USING ERRCODE = '22023';
  END IF;

  PERFORM set_config('medora.user_subject', p_approved_by, true);

  SELECT COALESCE(MAX(version.version_number), 0) + 1
    INTO next_version
  FROM medora.patient_message_versions AS version
  WHERE version.organization_id = p_organization_id
    AND version.document_id = p_document_id
    AND version.language = p_language;

  RETURN QUERY
  INSERT INTO medora.patient_message_versions (
    organization_id, document_id, language, content_object_key,
    content_sha256, approved_by, approved_at, version_number
  )
  VALUES (
    p_organization_id, p_document_id, p_language, p_content_object_key,
    p_content_sha256, p_approved_by, approval_time, next_version
  )
  RETURNING patient_message_versions.id,
    patient_message_versions.version_number,
    patient_message_versions.approved_at;

  INSERT INTO medora.audit_events (
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  )
  VALUES (
    p_organization_id, p_approved_by, 'patient_message_version_approved',
    'patient_message_version',
    (SELECT version.id FROM medora.patient_message_versions AS version
      WHERE version.organization_id = p_organization_id
        AND version.document_id = p_document_id
        AND version.language = p_language
        AND version.version_number = next_version),
    jsonb_build_object('language', p_language, 'version_number', next_version, 'source_document_id', p_document_id)
  );
END;
$function$;

REVOKE ALL ON FUNCTION medora.create_patient_message_version(uuid,uuid,text,text,text,text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.create_patient_message_version(uuid,uuid,text,text,text,text)
  TO service_role;

COMMIT;
