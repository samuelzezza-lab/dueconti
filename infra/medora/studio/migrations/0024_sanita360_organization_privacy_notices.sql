-- Store the data controller's approved patient notice per studio.
-- A QR claim is accepted only against the exact notice version currently
-- configured for the organization that owns that QR share.
BEGIN;

CREATE TABLE medora.organization_patient_notices (
  organization_id uuid PRIMARY KEY
    REFERENCES medora.organizations(id) ON DELETE CASCADE,
  version text NOT NULL CHECK (version ~ '^[a-f0-9]{64}$'),
  controller_name text NOT NULL CHECK (length(controller_name) BETWEEN 2 AND 200),
  contact text NOT NULL CHECK (length(contact) BETWEEN 5 AND 300),
  notice_text text NOT NULL CHECK (length(notice_text) BETWEEN 100 AND 12000),
  updated_by text NOT NULL CHECK (length(updated_by) BETWEEN 1 AND 255),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE medora.organization_patient_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.organization_patient_notices FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_patient_notice_member_read
  ON medora.organization_patient_notices
  FOR SELECT
  USING (medora.is_org_member(organization_id));

CREATE POLICY organization_patient_notice_admin_insert
  ON medora.organization_patient_notices
  FOR INSERT
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']::text[]));

CREATE POLICY organization_patient_notice_admin_update
  ON medora.organization_patient_notices
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin']::text[]))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']::text[]));

GRANT SELECT, INSERT, UPDATE ON medora.organization_patient_notices TO service_role;
GRANT SELECT ON medora.organization_patient_notices TO medora_app;
GRANT SELECT ON medora.organization_patient_notices TO medora_qr_resolver;

-- Atomically save the notice and append an audit event. The API separately
-- verifies the signed-in user and organization membership before calling this.
CREATE OR REPLACE FUNCTION medora.save_organization_patient_notice(
  p_organization_id uuid,
  p_actor_subject text,
  p_version text,
  p_controller_name text,
  p_contact text,
  p_notice_text text
)
RETURNS TABLE(version text, controller_name text, contact text, notice_text text, updated_at timestamptz)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  selected_role text;
  saved medora.organization_patient_notices%ROWTYPE;
BEGIN
  IF p_version IS NULL OR NOT (p_version ~ '^[a-f0-9]{64}$')
     OR p_controller_name IS NULL OR length(btrim(p_controller_name)) NOT BETWEEN 2 AND 200
     OR p_contact IS NULL OR length(btrim(p_contact)) NOT BETWEEN 5 AND 300
     OR p_notice_text IS NULL OR length(btrim(p_notice_text)) NOT BETWEEN 100 AND 12000
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255 THEN
    RAISE EXCEPTION 'Dati dell’informativa non validi' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO selected_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active';

  IF selected_role IS NULL OR selected_role NOT IN ('owner','admin') THEN
    RAISE EXCEPTION 'Solo proprietario o amministratore può modificare l’informativa'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO medora.organization_patient_notices (
    organization_id, version, controller_name, contact, notice_text, updated_by, updated_at
  )
  VALUES (
    p_organization_id, p_version, btrim(p_controller_name), btrim(p_contact),
    btrim(p_notice_text), p_actor_subject, clock_timestamp()
  )
  ON CONFLICT (organization_id) DO UPDATE SET
    version = EXCLUDED.version,
    controller_name = EXCLUDED.controller_name,
    contact = EXCLUDED.contact,
    notice_text = EXCLUDED.notice_text,
    updated_by = EXCLUDED.updated_by,
    updated_at = EXCLUDED.updated_at
  RETURNING * INTO saved;

  INSERT INTO medora.audit_events (
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  )
  VALUES (
    p_organization_id, p_actor_subject, 'patient_privacy_notice_updated',
    'privacy_notice', NULL,
    jsonb_build_object('notice_version', saved.version, 'updated_at', saved.updated_at)
  );

  RETURN QUERY SELECT saved.version, saved.controller_name, saved.contact, saved.notice_text, saved.updated_at;
END;
$function$;

REVOKE ALL ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text)
  TO service_role;

-- Store the exact per-organization notice version acknowledged by the patient.
ALTER TABLE medora.qr_shares
  DROP CONSTRAINT IF EXISTS qr_shares_patient_acknowledgement_state_check;
ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_patient_acknowledgement_state_check
  CHECK (
    (consumed_at IS NULL AND patient_recipient_confirmed_at IS NULL
      AND patient_privacy_notice_acknowledged_at IS NULL AND patient_privacy_notice_version IS NULL)
    OR
    (consumed_at IS NOT NULL AND patient_recipient_confirmed_at = consumed_at
      AND patient_privacy_notice_acknowledged_at = consumed_at
      AND patient_privacy_notice_version IS NOT NULL
      AND patient_privacy_notice_version ~ '^[a-f0-9]{64}$'
      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR NOT (p_privacy_notice_version ~ '^[a-f0-9]{64}$')
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;
)
     OR p_controller_name IS NULL OR length(btrim(p_controller_name)) NOT BETWEEN 2 AND 200
     OR p_contact IS NULL OR length(btrim(p_contact)) NOT BETWEEN 5 AND 300
     OR p_notice_text IS NULL OR length(btrim(p_notice_text)) NOT BETWEEN 100 AND 12000
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255 THEN
    RAISE EXCEPTION 'Dati dell’informativa non validi' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO selected_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active';

  IF selected_role IS NULL OR selected_role NOT IN ('owner','admin') THEN
    RAISE EXCEPTION 'Solo proprietario o amministratore può modificare l’informativa'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO medora.organization_patient_notices (
    organization_id, version, controller_name, contact, notice_text, updated_by, updated_at
  )
  VALUES (
    p_organization_id, p_version, btrim(p_controller_name), btrim(p_contact),
    btrim(p_notice_text), p_actor_subject, clock_timestamp()
  )
  ON CONFLICT (organization_id) DO UPDATE SET
    version = EXCLUDED.version,
    controller_name = EXCLUDED.controller_name,
    contact = EXCLUDED.contact,
    notice_text = EXCLUDED.notice_text,
    updated_by = EXCLUDED.updated_by,
    updated_at = EXCLUDED.updated_at
  RETURNING * INTO saved;

  INSERT INTO medora.audit_events (
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  )
  VALUES (
    p_organization_id, p_actor_subject, 'patient_privacy_notice_updated',
    'privacy_notice', NULL,
    jsonb_build_object('notice_version', saved.version, 'updated_at', saved.updated_at)
  );

  RETURN QUERY SELECT saved.version, saved.controller_name, saved.contact, saved.notice_text, saved.updated_at;
END;
$function$;

REVOKE ALL ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text)
  TO service_role;

-- Store the exact per-organization notice version acknowledged by the patient.
ALTER TABLE medora.qr_shares
  DROP CONSTRAINT IF EXISTS qr_shares_patient_acknowledgement_state_check;
ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_patient_acknowledgement_state_check
  CHECK (
    (consumed_at IS NULL AND patient_recipient_confirmed_at IS NULL
      AND patient_privacy_notice_acknowledged_at IS NULL AND patient_privacy_notice_version IS NULL)
    OR
    (consumed_at IS NOT NULL AND patient_recipient_confirmed_at = consumed_at
      AND patient_privacy_notice_acknowledged_at = consumed_at
      AND patient_privacy_notice_version IS NOT NULL
      AND patient_privacy_notice_version ~ '^[a-f0-9]{64}      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;
)
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;
)
     OR p_controller_name IS NULL OR length(btrim(p_controller_name)) NOT BETWEEN 2 AND 200
     OR p_contact IS NULL OR length(btrim(p_contact)) NOT BETWEEN 5 AND 300
     OR p_notice_text IS NULL OR length(btrim(p_notice_text)) NOT BETWEEN 100 AND 12000
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255 THEN
    RAISE EXCEPTION 'Dati dell’informativa non validi' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO selected_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active';

  IF selected_role IS NULL OR selected_role NOT IN ('owner','admin') THEN
    RAISE EXCEPTION 'Solo proprietario o amministratore può modificare l’informativa'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO medora.organization_patient_notices (
    organization_id, version, controller_name, contact, notice_text, updated_by, updated_at
  )
  VALUES (
    p_organization_id, p_version, btrim(p_controller_name), btrim(p_contact),
    btrim(p_notice_text), p_actor_subject, clock_timestamp()
  )
  ON CONFLICT (organization_id) DO UPDATE SET
    version = EXCLUDED.version,
    controller_name = EXCLUDED.controller_name,
    contact = EXCLUDED.contact,
    notice_text = EXCLUDED.notice_text,
    updated_by = EXCLUDED.updated_by,
    updated_at = EXCLUDED.updated_at
  RETURNING * INTO saved;

  INSERT INTO medora.audit_events (
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  )
  VALUES (
    p_organization_id, p_actor_subject, 'patient_privacy_notice_updated',
    'privacy_notice', NULL,
    jsonb_build_object('notice_version', saved.version, 'updated_at', saved.updated_at)
  );

  RETURN QUERY SELECT saved.version, saved.controller_name, saved.contact, saved.notice_text, saved.updated_at;
END;
$function$;

REVOKE ALL ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text)
  TO service_role;

-- Store the exact per-organization notice version acknowledged by the patient.
ALTER TABLE medora.qr_shares
  DROP CONSTRAINT IF EXISTS qr_shares_patient_acknowledgement_state_check;
ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_patient_acknowledgement_state_check
  CHECK (
    (consumed_at IS NULL AND patient_recipient_confirmed_at IS NULL
      AND patient_privacy_notice_acknowledged_at IS NULL AND patient_privacy_notice_version IS NULL)
    OR
    (consumed_at IS NOT NULL AND patient_recipient_confirmed_at = consumed_at
      AND patient_privacy_notice_acknowledged_at = consumed_at
      AND patient_privacy_notice_version IS NOT NULL
      AND patient_privacy_notice_version ~ '^[a-f0-9]{64}      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;

      AND patient_message_version_id IS NOT NULL)
  );

-- Replace the resolver so the claimed QR, approved language and notice version
-- must all belong to the same organization in one atomic database statement.
CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_recipient_confirmed boolean,
  p_privacy_notice_acknowledged boolean,
  p_privacy_notice_version text
)
RETURNS TABLE (organization_id uuid, document_id uuid, session_expires_at timestamptz, language text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  claimed medora.qr_shares%ROWTYPE;
  selected_language text;
BEGIN
  IF p_recipient_confirmed IS DISTINCT FROM true
     OR p_privacy_notice_acknowledged IS DISTINCT FROM true
     OR p_privacy_notice_version IS NULL OR p_privacy_notice_version !~ '^[a-f0-9]{64}$'
     OR length(p_qr_token_sha256) <> 64 OR p_qr_token_sha256 ~ '[^a-f0-9]'
     OR length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN
    RETURN;
  END IF;

  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      patient_recipient_confirmed_at = transaction_timestamp(),
      patient_privacy_notice_acknowledged_at = transaction_timestamp(),
      patient_privacy_notice_version = p_privacy_notice_version,
      consumed_language = version.language,
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  FROM medora.patient_message_versions AS version
  JOIN medora.organization_patient_notices AS notice
    ON notice.organization_id = version.organization_id
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.organization_id = version.organization_id
    AND share.patient_message_version_id = version.id
    AND notice.version = p_privacy_notice_version
    AND share.max_views = 1 AND share.view_count = 0
    AND share.consumed_at IS NULL AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
  RETURNING share.* INTO claimed;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT version.language INTO selected_language
  FROM medora.patient_message_versions AS version
  WHERE version.id = claimed.patient_message_version_id
    AND version.organization_id = claimed.organization_id;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object(
      'recipient_confirmed', true,
      'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version,
      'language', selected_language
    )
  );

  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text,text,boolean,boolean,text) TO medora_app, service_role;

COMMIT;
