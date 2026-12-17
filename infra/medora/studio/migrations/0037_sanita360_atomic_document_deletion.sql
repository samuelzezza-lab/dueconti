-- Finalize document metadata deletion and its audit event in one transaction.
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

  SELECT document.id INTO v_document_id
  FROM medora.documents AS document
  WHERE document.organization_id = p_organization_id
    AND document.id = p_document_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.qr_shares AS share
    WHERE share.organization_id = p_organization_id
      AND share.document_id = p_document_id
      AND (
        (share.consumed_at IS NULL AND share.revoked_at IS NULL)
        OR
        (share.consumed_at IS NOT NULL AND share.patient_session_revoked_at IS NULL)
      )
  ) THEN
    RAISE EXCEPTION 'Tutte le condivisioni QR e le sessioni paziente devono essere revocate prima della cancellazione.' USING ERRCODE = '23514';
  END IF;

  DELETE FROM medora.qr_shares
  WHERE organization_id = p_organization_id AND document_id = p_document_id;

  DELETE FROM medora.patient_message_versions
  WHERE organization_id = p_organization_id AND document_id = p_document_id;

  DELETE FROM medora.documents
  WHERE organization_id = p_organization_id AND id = p_document_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, p_actor_subject, 'document_deleted', 'document', p_document_id,
    jsonb_build_object(
      'linked_versions', p_linked_versions,
      'private_objects', p_private_objects,
      'qr_shares_revoked_before_delete', true
    )
  );

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION medora.complete_document_deletion(uuid, uuid, text, integer, integer)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.complete_document_deletion(uuid, uuid, text, integer, integer)
  TO service_role;

COMMIT;
