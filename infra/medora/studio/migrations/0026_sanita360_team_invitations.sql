-- Sanità360 collaborator invitations: expiring, single-use, email-bound tokens.
-- The raw invitation token is never stored; only its SHA-256 digest is persisted.
BEGIN;

CREATE TABLE medora.team_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(btrim(email)) AND length(email) BETWEEN 5 AND 254),
  role text NOT NULL CHECK (role IN ('admin','professional','assistant','read_only')),
  token_sha256 text NOT NULL UNIQUE CHECK (token_sha256 ~ '^[a-f0-9]{64}$'),
  created_by text NOT NULL CHECK (length(created_by) BETWEEN 1 AND 255),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  accepted_by text,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((accepted_at IS NULL) = (accepted_by IS NULL)),
  CHECK (accepted_at IS NULL OR revoked_at IS NULL)
);

CREATE INDEX team_invitations_org_created_idx
  ON medora.team_invitations(organization_id, created_at DESC);
CREATE UNIQUE INDEX team_invitations_one_pending_per_email_idx
  ON medora.team_invitations(organization_id, lower(email))
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

ALTER TABLE medora.team_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.team_invitations FORCE ROW LEVEL SECURITY;

-- Invitation tokens and invitee email addresses are never readable by browser roles.
REVOKE ALL ON medora.team_invitations FROM PUBLIC, anon, authenticated, medora_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON medora.team_invitations TO service_role;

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
  v_invite medora.team_invitations%ROWTYPE;
  v_name text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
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
