-- One-time patient QR acknowledgement and short-lived read session.
-- DRAFT ONLY: no database is provisioned; review and test with the selected
-- PostgreSQL provider and dedicated resolver role before applying.
BEGIN;

ALTER TABLE medora.qr_shares
  ADD COLUMN consumed_at timestamptz,
  ADD COLUMN patient_acknowledged_at timestamptz,
  ADD COLUMN consumed_language text,
  ADD COLUMN patient_session_token_sha256 text,
  ADD COLUMN patient_session_expires_at timestamptz;

ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_single_use_only CHECK (max_views = 1),
  ADD CONSTRAINT qr_shares_consumed_language_check
    CHECK (consumed_language IS NULL OR consumed_language IN (
      'it','en','fr','es','de','pt','ro','sq','ar','zh','ru','uk','pl','bn',
      'hi','ur','pa','tr','nl','el','sr','hr','bg','hu','cs','sk','sv','ja','tl','fa'
    )),
  ADD CONSTRAINT qr_shares_patient_session_hash_check
    CHECK (patient_session_token_sha256 IS NULL OR patient_session_token_sha256 ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT qr_shares_consumed_state_check
    CHECK (
      (
        consumed_at IS NULL
        AND patient_acknowledged_at IS NULL
        AND consumed_language IS NULL
        AND patient_session_token_sha256 IS NULL
        AND patient_session_expires_at IS NULL
      )
      OR
      (
        consumed_at IS NOT NULL
        AND patient_acknowledged_at = consumed_at
        AND consumed_language IS NOT NULL
        AND patient_session_token_sha256 IS NOT NULL
        AND patient_session_expires_at > consumed_at
        AND patient_session_expires_at <= consumed_at + interval '30 minutes'
        AND revoked_at IS NOT NULL
      )
    );

CREATE INDEX qr_shares_patient_session_idx
  ON medora.qr_shares(patient_session_token_sha256, patient_session_expires_at)
  WHERE patient_session_token_sha256 IS NOT NULL;

CREATE OR REPLACE FUNCTION medora.validate_qr_share_initial_state()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $qr_lifetime$
BEGIN
  IF NEW.expires_at <= clock_timestamp()
     OR NEW.expires_at > clock_timestamp() + interval '30 minutes' THEN
    RAISE EXCEPTION 'Il QR deve scadere entro 30 minuti dalla creazione.'
      USING ERRCODE = '23514';
  END IF;
  IF NEW.view_count <> 0
     OR NEW.revoked_at IS NOT NULL
     OR NEW.consumed_at IS NOT NULL
     OR NEW.patient_session_token_sha256 IS NOT NULL THEN
    RAISE EXCEPTION 'Un nuovo QR deve essere inutilizzato e non revocato.'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$qr_lifetime$;

REVOKE ALL ON FUNCTION medora.validate_qr_share_initial_state() FROM PUBLIC;

CREATE TRIGGER qr_shares_validate_initial_state
  BEFORE INSERT ON medora.qr_shares
  FOR EACH ROW EXECUTE FUNCTION medora.validate_qr_share_initial_state();

COMMIT;

-- Atomic claim contract for the future anonymous resolver:
-- 1. Generate a fresh 256-bit patient-session token in the server.
-- 2. Hash both the presented QR token and the new session token.
-- 3. In ONE database transaction, update the matching qr_shares row only if
--    token_sha256 matches, revoked_at IS NULL, consumed_at IS NULL,
--    expires_at > transaction_timestamp(), view_count < max_views.
-- 4. Set consumed_at = patient_acknowledged_at = transaction_timestamp(),
--    consumed_language, patient_session_token_sha256, patient_session_expires_at
--    (no more than 30 minutes ahead), revoked_at to the same timestamp and
--    increment view_count. Require exactly one updated row; otherwise reject.
-- 5. Set the raw patient-session token only in a Secure, HttpOnly, SameSite=Strict
--    cookie; never put it in a URL, analytics, logs or page source.
-- 6. The patient read endpoint must validate the session hash and expiry,
--    return only the pre-approved content for consumed_language, use
--    Cache-Control: no-store and Referrer-Policy: no-referrer, and never
--    regenerate or modify the approved translation.
-- 7. The clinician UI polls/subscribes to delivery status and removes the QR
--    as soon as the server confirms consumption. Hiding the QR in the browser
--    is not a security control; server-side revocation is authoritative.
-- 8. Keep the minimum delivery audit event; do not hard-delete the audit trail.
