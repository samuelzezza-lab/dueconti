-- Disconnect a calendar connection and write its audit event atomically.
BEGIN;

CREATE OR REPLACE FUNCTION medora.disconnect_calendar_connection(
  p_organization_id uuid,
  p_connection_id uuid,
  p_actor_subject text
)
RETURNS TABLE(disconnected boolean, provider text, professional_subject text)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_actor_role text;
  v_connection medora.calendar_connections%ROWTYPE;
BEGIN
  SELECT membership.role INTO v_actor_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active'
    AND membership.role IN ('owner','admin','professional');
  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Non autorizzato a scollegare il calendario.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_connection
  FROM medora.calendar_connections
  WHERE organization_id = p_organization_id AND id = p_connection_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text;
    RETURN;
  END IF;

  IF v_actor_role = 'professional' AND v_connection.professional_subject <> p_actor_subject THEN
    RAISE EXCEPTION 'Un professionista può scollegare solo il proprio calendario.' USING ERRCODE = '42501';
  END IF;

  DELETE FROM medora.calendar_connections
  WHERE organization_id = p_organization_id AND id = p_connection_id;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, p_actor_subject, 'calendar_disconnected',
    'calendar_connection', p_connection_id,
    jsonb_build_object('provider', v_connection.provider,
      'professional_subject', v_connection.professional_subject)
  );

  RETURN QUERY SELECT true, v_connection.provider, v_connection.professional_subject;
END;
$function$;

REVOKE ALL ON FUNCTION medora.disconnect_calendar_connection(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.disconnect_calendar_connection(uuid, uuid, text)
  TO service_role;

COMMIT;
