-- Bind each one-time QR to the exact language/version approved by the clinician.
-- Record patient notice acknowledgement and recipient declaration without
-- treating either as a blanket GDPR consent. Draft until dedicated DB review.
BEGIN;

ALTER TABLE medora.qr_shares
  DROP CONSTRAINT IF EXISTS qr_shares_patient_message_version_state_check;
ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_patient_message_version_state_check
  CHECK (patient_message_version_id IS NOT NULL OR consumed_at IS NULL);

ALTER TABLE medora.qr_shares
  ADD COLUMN patient_recipient_confirmed_at timestamptz,
  ADD COLUMN patient_privacy_notice_acknowledged_at timestamptz,
  ADD COLUMN patient_privacy_notice_version text;
ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_patient_acknowledgement_state_check
  CHECK (
    (consumed_at IS NULL AND patient_recipient_confirmed_at IS NULL
      AND patient_privacy_notice_acknowledged_at IS NULL AND patient_privacy_notice_version IS NULL)
    OR
    (consumed_at IS NOT NULL AND patient_recipient_confirmed_at = consumed_at
      AND patient_privacy_notice_acknowledged_at = consumed_at
      AND patient_privacy_notice_version = 'sanita360-patient-notice-v1'
      AND patient_message_version_id IS NOT NULL)
  );

DROP FUNCTION IF EXISTS medora.claim_patient_qr(text, text, text);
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
     OR p_privacy_notice_version IS DISTINCT FROM 'sanita360-patient-notice-v1'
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
  WHERE share.token_sha256 = p_qr_token_sha256
    AND share.patient_message_version_id = version.id
    AND share.organization_id = version.organization_id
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
  VALUES (claimed.organization_id, 'patient-qr-anonymous', 'patient_qr_claimed', 'qr_share', claimed.id,
    jsonb_build_object('recipient_confirmed', true, 'privacy_notice_acknowledged', true,
      'privacy_notice_version', p_privacy_notice_version, 'language', selected_language));
  RETURN QUERY SELECT claimed.organization_id, claimed.document_id, claimed.patient_session_expires_at, selected_language;
END;
$func$;

GRANT INSERT ON medora.audit_events TO medora_qr_resolver;
-- PostgreSQL requires the target owner to have CREATE on the containing schema.
GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.claim_patient_qr(text, text, boolean, boolean, text) OWNER TO medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text, text, boolean, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text, text, boolean, boolean, text) TO medora_app;
-- The Next.js server adapter calls this resolver with Supabase service_role after JWT validation.
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text, text, boolean, boolean, text) TO service_role;
-- Narrow grants required by the server-side QR create/revoke adapter.
-- The service_role key is never sent to the browser; API routes validate the
-- user JWT and active organization membership before these operations.
GRANT SELECT ON medora.patient_message_versions TO service_role;
GRANT SELECT, INSERT ON medora.qr_shares TO service_role;
GRANT UPDATE (revoked_at, patient_session_revoked_at) ON medora.qr_shares TO service_role;
GRANT INSERT ON medora.audit_events TO service_role;
GRANT USAGE ON SEQUENCE medora.audit_events_id_seq TO service_role;

-- Log each successful content read without storing the message or patient identity.
CREATE OR REPLACE FUNCTION medora.read_patient_qr_message(p_patient_session_token_sha256 text)
RETURNS TABLE (language text, content_object_key text, content_sha256 text, session_expires_at timestamptz)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $func$
DECLARE
  matched_share medora.qr_shares%ROWTYPE;
  matched_version medora.patient_message_versions%ROWTYPE;
BEGIN
  IF length(p_patient_session_token_sha256) <> 64 OR p_patient_session_token_sha256 ~ '[^a-f0-9]' THEN RETURN; END IF;
  SELECT share.* INTO matched_share
  FROM medora.qr_shares AS share
  JOIN medora.patient_message_versions AS version
    ON version.organization_id = share.organization_id
   AND version.id = share.patient_message_version_id
   AND version.language = share.consumed_language
  WHERE share.patient_session_token_sha256 = p_patient_session_token_sha256
    AND share.consumed_at IS NOT NULL
    AND share.patient_session_revoked_at IS NULL
    AND share.patient_session_expires_at > transaction_timestamp();
  IF NOT FOUND THEN RETURN; END IF;
  SELECT version.* INTO matched_version
  FROM medora.patient_message_versions AS version
  WHERE version.organization_id = matched_share.organization_id
    AND version.id = matched_share.patient_message_version_id;
  IF NOT FOUND THEN RETURN; END IF;
  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (matched_share.organization_id, 'patient-qr-anonymous', 'patient_qr_message_read', 'qr_share',
    matched_share.id, jsonb_build_object('language', matched_version.language));
  RETURN QUERY SELECT matched_version.language, matched_version.content_object_key,
    matched_version.content_sha256, matched_share.patient_session_expires_at;
END;
$func$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.read_patient_qr_message(text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.read_patient_qr_message(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION medora.read_patient_qr_message(text) TO medora_app;

COMMIT;

-- This migration records a notice acknowledgement and recipient self-declaration.
-- It does NOT prove the person's identity and does NOT collect a blanket consent.
-- The institution must configure and deliver its own approved privacy notice.
-- Any consent legally required for a separate purpose must be a distinct,
-- purpose-specific workflow, reviewed by the controller/DPO before activation.