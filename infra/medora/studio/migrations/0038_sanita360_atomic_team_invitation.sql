-- Create collaborator invitation and its audit event in one transaction.
BEGIN;

CREATE OR REPLACE FUNCTION medora.create_team_invitation(
  p_organization_id uuid,
  p_email text,
  p_role text,
  p_token_sha256 text,
  p_actor_subject text,
  p_expires_at timestamptz
)
RETURNS TABLE(invitation_id uuid)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_actor_role text;
  v_invitation_id uuid;
  v_now timestamptz := statement_timestamp();
  v_pending_count integer;
  v_actor_count integer;
BEGIN
  IF p_email IS NULL OR p_email <> lower(btrim(p_email))
     OR length(p_email) NOT BETWEEN 5 AND 254
     OR p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     OR p_role IS NULL OR p_role NOT IN ('admin','professional','assistant','read_only')
     OR p_token_sha256 IS NULL OR p_token_sha256 !~ '^[a-f0-9]{64}$'
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255
     OR p_expires_at IS NULL OR p_expires_at <= v_now OR p_expires_at > v_now + interval '7 days' THEN
    RAISE EXCEPTION 'Parametri invito non validi.' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO v_actor_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active'
    AND membership.role IN ('owner','admin')
  FOR SHARE;
  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Non autorizzato a invitare collaboratori.' USING ERRCODE = '42501';
  END IF;
  IF p_role = 'admin' AND v_actor_role <> 'owner' THEN
    RAISE EXCEPTION 'Solo il proprietario può invitare un amministratore.' USING ERRCODE = '42501';
  END IF;

  PERFORM 1 FROM medora.organizations
  WHERE id = p_organization_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Studio non trovato.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE medora.team_invitations
  SET revoked_at = v_now
  WHERE organization_id = p_organization_id
    AND email = p_email
    AND accepted_at IS NULL
    AND revoked_at IS NULL
    AND expires_at <= v_now;

  IF EXISTS (
    SELECT 1 FROM medora.team_invitations
    WHERE organization_id = p_organization_id
      AND email = p_email
      AND accepted_at IS NULL
      AND revoked_at IS NULL
      AND expires_at > v_now
  ) THEN
    RAISE EXCEPTION 'Esiste già un invito valido per questo indirizzo.' USING ERRCODE = '23505';
  END IF;

  SELECT count(*) INTO v_pending_count
  FROM medora.team_invitations
  WHERE organization_id = p_organization_id
    AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > v_now;
  IF v_pending_count >= 25 THEN
    RAISE EXCEPTION 'Limite di inviti in attesa raggiunto.' USING ERRCODE = '54000';
  END IF;

  SELECT count(*) INTO v_actor_count
  FROM medora.team_invitations
  WHERE organization_id = p_organization_id
    AND created_by = p_actor_subject
    AND created_at >= v_now - interval '1 hour';
  IF v_actor_count >= 10 THEN
    RAISE EXCEPTION 'Limite di inviti per ora raggiunto.' USING ERRCODE = '54000';
  END IF;

  INSERT INTO medora.team_invitations(
    organization_id, email, role, token_sha256, created_by, expires_at
  ) VALUES (
    p_organization_id, p_email, p_role, p_token_sha256, p_actor_subject, p_expires_at
  ) RETURNING id INTO v_invitation_id;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, p_actor_subject, 'team_invitation_created',
    'team_invitation', v_invitation_id,
    jsonb_build_object('role', p_role, 'expires_at', p_expires_at)
  );

  RETURN QUERY SELECT v_invitation_id;
END;
$function$;

REVOKE ALL ON FUNCTION medora.create_team_invitation(uuid, text, text, text, text, timestamptz)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.create_team_invitation(uuid, text, text, text, text, timestamptz)
  TO service_role;

COMMIT;
