-- Approved patient-facing message versions and atomic one-time QR claim.
-- DRAFT ONLY. Before applying, provision:
--   medora_app (dedicated application role, NOBYPASSRLS)
--   medora_qr_resolver (NOLOGIN, BYPASSRLS, no memberships granted)
-- The resolver role receives only the narrow table privileges below and owns
-- only the two SECURITY DEFINER functions in this migration.
BEGIN;

CREATE TABLE medora.patient_message_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL,
  language text NOT NULL CHECK (language IN (
    'it','en','fr','es','de','pt','ro','sq','ar','zh','ru','uk','pl','bn',
    'hi','ur','pa','tr','nl','el','sr','hr','bg','hu','cs','sk','sv','ja','tl','fa'
  )),
  content_object_key text NOT NULL UNIQUE,
  content_sha256 text NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  approved_by text NOT NULL CHECK (length(approved_by) BETWEEN 1 AND 255),
  approved_at timestamptz NOT NULL,
  version_number integer NOT NULL CHECK (version_number >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (organization_id, document_id)
    REFERENCES medora.documents(organization_id, id) ON DELETE CASCADE,
  UNIQUE (organization_id, id),
  UNIQUE (organization_id, document_id, language, version_number)
);

CREATE INDEX patient_message_versions_document_idx
  ON medora.patient_message_versions(organization_id, document_id, language, version_number DESC);

CREATE OR REPLACE FUNCTION medora.validate_patient_message_version()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $medora_validate$
DECLARE
  source_scan_status text;
BEGIN
  SELECT document.scan_status
    INTO source_scan_status
    FROM medora.documents AS document
    WHERE document.organization_id = NEW.organization_id
      AND document.id = NEW.document_id;

  IF source_scan_status IS DISTINCT FROM 'clean' THEN
    RAISE EXCEPTION 'Il documento deve superare la scansione prima della condivisione al paziente.';
  END IF;
  IF NEW.approved_by IS DISTINCT FROM nullif(current_setting('medora.user_subject', true), '') THEN
    RAISE EXCEPTION 'Il professionista approvatore deve corrispondere alla sessione verificata.';
  END IF;
  IF NEW.approved_at > clock_timestamp() THEN
    RAISE EXCEPTION 'La data di approvazione non può essere futura.';
  END IF;
  RETURN NEW;
END;
$medora_validate$;

REVOKE ALL ON FUNCTION medora.validate_patient_message_version() FROM PUBLIC;

CREATE TRIGGER patient_message_versions_require_clean_document
  BEFORE INSERT ON medora.patient_message_versions
  FOR EACH ROW EXECUTE FUNCTION medora.validate_patient_message_version();

ALTER TABLE medora.qr_shares
  ADD COLUMN patient_message_version_id uuid,
  ADD CONSTRAINT qr_shares_patient_message_version_fk
    FOREIGN KEY (organization_id, patient_message_version_id)
    REFERENCES medora.patient_message_versions(organization_id, id),
  ADD CONSTRAINT qr_shares_patient_message_version_state_check
    CHECK (
      (consumed_at IS NULL AND patient_message_version_id IS NULL)
      OR
      (consumed_at IS NOT NULL AND patient_message_version_id IS NOT NULL)
    );

ALTER TABLE medora.patient_message_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.patient_message_versions FORCE ROW LEVEL SECURITY;

CREATE POLICY patient_message_versions_member_select
  ON medora.patient_message_versions
  FOR SELECT USING (medora.is_org_member(organization_id));

CREATE POLICY patient_message_versions_professional_insert
  ON medora.patient_message_versions
  FOR INSERT WITH CHECK (
    approved_by = nullif(current_setting('medora.user_subject', true), '')
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional'])
  );

CREATE POLICY patient_message_versions_admin_delete
  ON medora.patient_message_versions
  FOR DELETE USING (
    medora.has_org_role(organization_id, ARRAY['owner','admin'])
  );

CREATE OR REPLACE FUNCTION medora.reject_patient_message_version_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $$
BEGIN
  RAISE EXCEPTION 'Le versioni approvate dei messaggi paziente sono immutabili; crea una nuova versione del documento.'
    USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER patient_message_versions_immutable
  BEFORE UPDATE ON medora.patient_message_versions
  FOR EACH ROW EXECUTE FUNCTION medora.reject_patient_message_version_mutation();

-- Provisioning prerequisite: medora_qr_resolver must be NOLOGIN + BYPASSRLS.
-- The migration session (Supabase postgres) needs membership to assign function
-- ownership; this does not grant the resolver role to application users.
GRANT medora_qr_resolver TO postgres;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'medora_qr_resolver'
      AND rolbypassrls = true
      AND rolcanlogin = false
  ) THEN
    RAISE EXCEPTION 'Provisionare prima medora_qr_resolver come NOLOGIN BYPASSRLS, senza membership ad altri ruoli.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'medora_app'
      AND rolbypassrls = false
  ) THEN
    RAISE EXCEPTION 'Provisionare prima medora_app con NOBYPASSRLS.';
  END IF;
END;
$$;

GRANT USAGE, CREATE ON SCHEMA medora TO medora_qr_resolver;
GRANT SELECT, UPDATE ON medora.qr_shares TO medora_qr_resolver;
GRANT SELECT ON medora.patient_message_versions TO medora_qr_resolver;

GRANT SELECT, INSERT, DELETE ON medora.patient_message_versions TO medora_app;

CREATE OR REPLACE FUNCTION medora.claim_patient_qr(
  p_qr_token_sha256 text,
  p_patient_session_token_sha256 text,
  p_language text
)
RETURNS TABLE (
  organization_id uuid,
  document_id uuid,
  session_expires_at timestamptz
)
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $$
  UPDATE medora.qr_shares AS share
  SET consumed_at = transaction_timestamp(),
      patient_acknowledged_at = transaction_timestamp(),
      consumed_language = p_language,
      patient_message_version_id = (
        SELECT version.id
        FROM medora.patient_message_versions AS version
        WHERE version.organization_id = share.organization_id
          AND version.document_id = share.document_id
          AND version.language = p_language
        ORDER BY version.version_number DESC
        LIMIT 1
      ),
      patient_session_token_sha256 = p_patient_session_token_sha256,
      patient_session_expires_at = transaction_timestamp() + interval '30 minutes',
      revoked_at = transaction_timestamp(),
      view_count = view_count + 1
  WHERE share.token_sha256 = p_qr_token_sha256
    AND p_qr_token_sha256 ~ '^[a-f0-9]{64}$'
    AND p_patient_session_token_sha256 ~ '^[a-f0-9]{64}$'
    AND p_language IN (
      'it','en','fr','es','de','pt','ro','sq','ar','zh','ru','uk','pl','bn',
      'hi','ur','pa','tr','nl','el','sr','hr','bg','hu','cs','sk','sv','ja','tl','fa'
    )
    AND share.max_views = 1
    AND share.view_count = 0
    AND share.consumed_at IS NULL
    AND share.revoked_at IS NULL
    AND share.expires_at > transaction_timestamp()
    AND EXISTS (
      SELECT 1
      FROM medora.patient_message_versions AS version
      WHERE version.organization_id = share.organization_id
        AND version.document_id = share.document_id
        AND version.language = p_language
    )
  RETURNING share.organization_id, share.document_id, share.patient_session_expires_at;
$$;

ALTER FUNCTION medora.claim_patient_qr(text, text, text) OWNER TO medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.claim_patient_qr(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text, text, text) TO medora_app;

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
    AND share.revoked_at IS NOT NULL
    AND share.patient_session_expires_at > transaction_timestamp();
$$;

ALTER FUNCTION medora.read_patient_qr_message(text) OWNER TO medora_qr_resolver;
REVOKE CREATE ON SCHEMA medora FROM medora_qr_resolver;
REVOKE ALL ON FUNCTION medora.read_patient_qr_message(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION medora.read_patient_qr_message(text) TO medora_app;

COMMIT;

-- The API generates both random tokens, hashes them, calls claim_patient_qr
-- with hashes only, and sets the raw patient-session token in a Secure,
-- HttpOnly, SameSite=Strict cookie. The raw QR token and patient token must
-- never enter logs, analytics, URL query strings, referrers or database rows.
-- The QR binds permanently to one immutable approved translation version.
-- The read function returns only that version's private object key and checksum;
-- the API must fetch it from private storage and send Cache-Control: no-store.
-- The patient QR is invalid after the first successful claim; the patient
-- session is valid for up to 30 minutes. Manual revocation before claim remains
-- possible through the authenticated professional endpoint.
