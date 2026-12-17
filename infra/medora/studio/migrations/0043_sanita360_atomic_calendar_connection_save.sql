-- Persist a calendar connection and its audit event atomically.
BEGIN;

CREATE OR REPLACE FUNCTION medora.save_calendar_connection(
  p_organization_id uuid,
  p_professional_subject text,
  p_connected_by text,
  p_provider text,
  p_external_account_label text,
  p_external_calendar_id text,
  p_credential_ciphertext text
)
RETURNS TABLE(connection_id uuid, was_created boolean)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_actor_role text;
  v_existing_id uuid;
  v_connection_id uuid;
BEGIN
  IF p_organization_id IS NULL
     OR p_professional_subject IS NULL OR length(p_professional_subject) NOT BETWEEN 1 AND 256
     OR p_connected_by IS NULL OR length(p_connected_by) NOT BETWEEN 1 AND 256
     OR p_provider IS NULL OR p_provider NOT IN ('google','microsoft')
     OR p_external_calendar_id IS NULL OR length(p_external_calendar_id) NOT BETWEEN 1 AND 1024
     OR (p_external_account_label IS NOT NULL AND length(p_external_account_label) > 320)
     OR p_credential_ciphertext IS NULL
     OR length(p_credential_ciphertext) NOT BETWEEN 41 AND 65536
     OR p_credential_ciphertext !~ '^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' THEN
    RAISE EXCEPTION 'Parametri di collegamento calendario non validi.' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO v_actor_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_connected_by
    AND membership.status = 'active'
    AND membership.role IN ('owner','admin','professional');
  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Non autorizzato a collegare il calendario.' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS target
    WHERE target.organization_id = p_organization_id
      AND target.user_subject = p_professional_subject
      AND target.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Il professionista non appartiene allo studio.' USING ERRCODE = '42501';
  END IF;

  IF v_actor_role = 'professional' AND p_connected_by <> p_professional_subject THEN
    RAISE EXCEPTION 'Un professionista può collegare soltanto il proprio calendario.' USING ERRCODE = '42501';
  END IF;

  SELECT connection.id INTO v_existing_id
  FROM medora.calendar_connections AS connection
  WHERE connection.organization_id = p_organization_id
    AND connection.professional_subject = p_professional_subject
    AND connection.provider = p_provider
    AND connection.external_calendar_id = p_external_calendar_id
  FOR UPDATE;

  IF v_existing_id IS NOT NULL THEN
    DELETE FROM medora.calendar_busy_slots AS busy
    WHERE busy.connection_id = v_existing_id;
  END IF;

  INSERT INTO medora.calendar_connections(
    organization_id, professional_subject, connected_by, provider,
    external_account_label, external_calendar_id, credential_ciphertext,
    sync_cursor_ciphertext, status, last_synced_at, last_error_code, updated_at
  ) VALUES (
    p_organization_id, p_professional_subject, p_connected_by, p_provider,
    p_external_account_label, p_external_calendar_id, p_credential_ciphertext,
    NULL, 'connected', NULL, NULL, statement_timestamp()
  )
  ON CONFLICT (organization_id, professional_subject, provider, external_calendar_id)
  DO UPDATE SET
    connected_by = EXCLUDED.connected_by,
    external_account_label = EXCLUDED.external_account_label,
    credential_ciphertext = EXCLUDED.credential_ciphertext,
    sync_cursor_ciphertext = NULL,
    status = 'connected',
    last_synced_at = NULL,
    last_error_code = NULL,
    updated_at = statement_timestamp()
  RETURNING id INTO v_connection_id;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, p_connected_by,
    CASE WHEN v_existing_id IS NULL THEN 'calendar_connected' ELSE 'calendar_reauthorized' END,
    'calendar_connection', v_connection_id,
    jsonb_build_object('provider', p_provider, 'professional_subject', p_professional_subject)
  );

  RETURN QUERY SELECT v_connection_id, v_existing_id IS NULL;
END;
$function$;

REVOKE ALL ON FUNCTION medora.save_calendar_connection(uuid,text,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.save_calendar_connection(uuid,text,text,text,text,text,text)
  TO service_role;

COMMIT;
