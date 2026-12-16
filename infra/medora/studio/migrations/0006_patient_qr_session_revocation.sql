-- Allow the clinic to revoke a patient reading session before its 30-minute expiry.
-- DRAFT ONLY. Apply only after the dedicated Medora roles and prior migrations
-- have been reviewed and provisioned in the dedicated Studio database.
BEGIN;

ALTER TABLE medora.qr_shares
  ADD COLUMN patient_session_revoked_at timestamptz,
  ADD CONSTRAINT qr_shares_patient_session_revocation_check
    CHECK (
      patient_session_revoked_at IS NULL
      OR (
        consumed_at IS NOT NULL
        AND patient_session_revoked_at >= consumed_at
      )
    );

CREATE OR REPLACE FUNCTION medora.guard_patient_session_revocation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $$
BEGIN
  IF OLD.patient_session_revoked_at IS NOT NULL
     AND NEW.patient_session_revoked_at IS DISTINCT FROM OLD.patient_session_revoked_at THEN
    RAISE EXCEPTION 'La revoca della sessione paziente è definitiva.';
  END IF;

  IF OLD.patient_session_revoked_at IS NULL
     AND NEW.patient_session_revoked_at IS NOT NULL THEN
    IF OLD.consumed_at IS NULL THEN
      RAISE EXCEPTION 'Non esiste una sessione paziente da revocare.';
    END IF;
    IF NEW.patient_session_revoked_at > clock_timestamp() THEN
      RAISE EXCEPTION 'La data di revoca non può essere futura.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER qr_shares_guard_patient_session_revocation
  BEFORE UPDATE OF patient_session_revoked_at ON medora.qr_shares
  FOR EACH ROW EXECUTE FUNCTION medora.guard_patient_session_revocation();

-- The application can read the share row and set only this revocation field.
-- RLS from migration 0003 still limits updates to owner/admin/professional.
GRANT SELECT ON medora.qr_shares TO medora_app;
GRANT UPDATE (patient_session_revoked_at) ON medora.qr_shares TO medora_app;

CREATE OR REPLACE FUNCTION medora.read_patient_qr_message(
  p_patient_session_token_sha256 text
)
RETURNS TABLE (
  language text,
  content_object_key text,
  content_sha256 text,
  session_expires_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $$
  SELECT version.language,
         version.content_object_key,
         version.content_sha256,
         share.patient_session_expires_at
  FROM medora.qr_shares AS share
  JOIN medora.patient_message_versions AS version
    ON version.organization_id = share.organization_id
   AND version.id = share.patient_message_version_id
   AND version.language = share.consumed_language
  WHERE share.patient_session_token_sha256 = p_patient_session_token_sha256
    AND p_patient_session_token_sha256 ~ '^[a-f0-9]{64}$'
    AND share.consumed_at IS NOT NULL
    AND share.patient_session_revoked_at IS NULL
    AND share.patient_session_expires_at > transaction_timestamp();
$$;

GRANT CREATE ON SCHEMA medora TO medora_qr_resolver;
ALTER FUNCTION medora.read_patient_qr_message(text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.read_patient_qr_message(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION medora.read_patient_qr_message(text) TO medora_app;

COMMIT;

-- A successful QR claim consumes the QR permanently. The clinic UI may then
-- remove the QR from its screen. The patient session remains valid for up to
-- 30 minutes unless the clinic revokes it; revocation immediately blocks reads.
-- This migration does not itself implement the HTTP endpoint, cookie, polling,
-- object storage fetch, or user interface.
