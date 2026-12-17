-- Make collaborator invitation revocation and its audit event atomic.
BEGIN;

CREATE OR REPLACE FUNCTION medora.revoke_team_invitation(
  p_organization_id uuid,
  p_invitation_id uuid,
  p_actor_subject text
)
RETURNS TABLE(invitation_id uuid, role text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_invite medora.team_invitations%ROWTYPE;
  v_actor_role text;
BEGIN
  SELECT membership.role INTO v_actor_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active'
    AND membership.role IN ('owner', 'admin');

  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Non autorizzato a revocare inviti.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_invite
  FROM medora.team_invitations
  WHERE id = p_invitation_id
    AND organization_id = p_organization_id
    AND accepted_at IS NULL
    AND revoked_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_invite.role = 'admin' AND v_actor_role <> 'owner' THEN
    RAISE EXCEPTION 'Solo il proprietario può revocare un invito amministratore.' USING ERRCODE = '42501';
  END IF;

  UPDATE medora.team_invitations
  SET revoked_at = statement_timestamp()
  WHERE id = v_invite.id
    AND accepted_at IS NULL
    AND revoked_at IS NULL;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, p_actor_subject, 'team_invitation_revoked',
    'team_invitation', v_invite.id,
    jsonb_build_object('role', v_invite.role)
  );

  RETURN QUERY SELECT v_invite.id, v_invite.role;
END;
$function$;

REVOKE ALL ON FUNCTION medora.revoke_team_invitation(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.revoke_team_invitation(uuid, uuid, text)
  TO service_role;

COMMIT;
