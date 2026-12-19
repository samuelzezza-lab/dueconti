BEGIN;
CREATE OR REPLACE FUNCTION medora.complete_document_deletion(
  p_organization_id uuid,
  p_document_id uuid,
  p_actor_subject text,
  p_linked_versions integer,
  p_private_objects integer
)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_actor_role text;
  v_document_id uuid;
  v_department_id uuid;
BEGIN
  IF p_linked_versions NOT BETWEEN 0 AND 500
     OR p_private_objects NOT BETWEEN 0 AND 502 THEN
    RAISE EXCEPTION 'Parametri di cancellazione non validi.' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO v_actor_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active'
    AND membership.role IN ('owner', 'admin', 'professional');
  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Non autorizzato a eliminare documenti.' USING ERRCODE = '42501';
  END IF;

  SELECT document.id, document.department_id
    INTO v_document_id, v_department_id
  FROM medora.documents AS document
  WHERE document.organization_id = p_organization_id
    AND document.id = p_document_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  DELETE FROM medora.patient_message_versions
  WHERE organization_id = p_organization_id AND document_id = p_document_id;

  DELETE FROM medora.documents
  WHERE organization_id = p_organization_id AND id = p_document_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO medora.audit_events(
    organization_id, department_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, v_department_id, p_actor_subject, 'document_deleted', 'document', p_document_id,
    jsonb_build_object(
      'linked_versions', p_linked_versions,
      'private_objects', p_private_objects,
      'patient_pdf_versions_removed', true
    )
  );

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION medora.complete_document_deletion(uuid, uuid, text, integer, integer)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.complete_document_deletion(uuid, uuid, text, integer, integer)
  TO service_role;

DO $retire_qr_functions$
DECLARE item record;
BEGIN
  FOR item IN
    SELECT p.oid::regprocedure::text AS signature
    FROM pg_proc AS p
    JOIN pg_namespace AS n ON n.oid = p.pronamespace
    WHERE n.nspname = 'medora'
      AND p.prokind = 'f'
      AND (
        p.proname ILIKE '%qr%'
        OR pg_get_functiondef(p.oid) ILIKE '%qr_shares%'
        OR pg_get_functiondef(p.oid) ILIKE '%patient_qr%'
      )
  LOOP
    EXECUTE format('DROP FUNCTION IF EXISTS %s CASCADE', item.signature);
  END LOOP;
END;
$retire_qr_functions$;

DROP TABLE IF EXISTS medora.qr_shares CASCADE;
COMMIT;
