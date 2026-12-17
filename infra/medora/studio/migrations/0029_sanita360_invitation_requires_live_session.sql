-- Invitation acceptance is a direct authenticated RPC; reject revoked JWT sessions here too.
BEGIN;

CREATE OR REPLACE FUNCTION medora.accept_team_invitation(p_token_sha256 text)
RETURNS TABLE(organization_id uuid, display_name text, role text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_email text;
  v_email_confirmed_at timestamptz;
  v_session_id uuid;
  v_invite medora.team_invitations%ROWTYPE;
  v_name text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;

  v_session_id := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  IF NOT medora.is_active_auth_session(auth.uid(), v_session_id) THEN
    RAISE EXCEPTION 'Sessione revocata o non più attiva.' USING ERRCODE = '28000';
  END IF;

  SELECT lower(btrim(email)), email_confirmed_at
    INTO v_email, v_email_confirmed_at
  FROM auth.users WHERE id = auth.uid();
  IF v_email IS NULL OR v_email = '' OR v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Accedi con un indirizzo email verificato.' USING ERRCODE = '28000';
  END IF;
  IF p_token_sha256 IS NULL OR p_token_sha256 !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invito non valido.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_invite
  FROM medora.team_invitations
  WHERE token_sha256 = p_token_sha256
  FOR UPDATE;

  IF NOT FOUND OR v_invite.accepted_at IS NOT NULL OR v_invite.revoked_at IS NOT NULL
     OR v_invite.expires_at <= now() OR v_invite.email <> v_email THEN
    RAISE EXCEPTION 'Invito non valido, scaduto o destinato a un altro indirizzo email.' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS inviter_membership
    WHERE inviter_membership.organization_id = v_invite.organization_id
      AND inviter_membership.user_subject = v_invite.created_by
      AND inviter_membership.status = 'active'
      AND inviter_membership.role IN ('owner','admin')
      AND (v_invite.role <> 'admin' OR inviter_membership.role = 'owner')
  ) THEN
    RAISE EXCEPTION 'L''invito non è più autorizzato dal gestore dello studio.' USING ERRCODE = '42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.memberships AS existing_membership
    WHERE existing_membership.organization_id = v_invite.organization_id
      AND existing_membership.user_subject = v_subject
  ) THEN
    RAISE EXCEPTION 'Esiste già una membership per questo account in questo studio.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO medora.memberships(organization_id, user_subject, role, status)
  VALUES (v_invite.organization_id, v_subject, v_invite.role, 'active');

  UPDATE medora.team_invitations
  SET accepted_at = now(), accepted_by = v_subject
  WHERE id = v_invite.id AND accepted_at IS NULL AND revoked_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invito già utilizzato.' USING ERRCODE = '23505';
  END IF;

  SELECT organization.display_name INTO v_name
  FROM medora.organizations AS organization
  WHERE organization.id = v_invite.organization_id;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    v_invite.organization_id, v_subject, 'team_invitation_accepted',
    'team_invitation', v_invite.id,
    jsonb_build_object('role', v_invite.role)
  );

  RETURN QUERY SELECT v_invite.organization_id, v_name, v_invite.role;
END;
$function$;

REVOKE ALL ON FUNCTION medora.accept_team_invitation(text) FROM PUBLIC, anon, medora_app;
GRANT EXECUTE ON FUNCTION medora.accept_team_invitation(text) TO authenticated;

COMMIT;
