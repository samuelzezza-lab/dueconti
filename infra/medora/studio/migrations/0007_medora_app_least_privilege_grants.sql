-- Least-privilege SQL grants for the dedicated Medora Studio application role.
-- DRAFT ONLY. Requires migrations 0001–0006 and role provisioning first.
BEGIN;

DO $$
DECLARE
  app_role record;
  resolver_oid oid;
  app_oid oid;
BEGIN
  SELECT oid, rolsuper, rolbypassrls
    INTO app_role
  FROM pg_roles
  WHERE rolname = 'medora_app';

  IF app_role.oid IS NULL THEN
    RAISE EXCEPTION 'Provisionare prima il ruolo medora_app.';
  END IF;
  IF app_role.rolsuper OR app_role.rolbypassrls THEN
    RAISE EXCEPTION 'medora_app deve essere NOBYPASSRLS e non superuser.';
  END IF;

  SELECT oid INTO resolver_oid FROM pg_roles WHERE rolname = 'medora_qr_resolver';
  app_oid := app_role.oid;
  IF resolver_oid IS NULL OR pg_has_role(app_oid, resolver_oid, 'MEMBER') THEN
    RAISE EXCEPTION 'medora_app non deve appartenere al ruolo privilegiato medora_qr_resolver.';
  END IF;
END;
$$;

GRANT USAGE ON SCHEMA medora TO medora_app;

-- Supabase server-side adapter: the current Next.js API validates the user JWT
-- first, then uses its secret service_role key only to read membership records
-- and invoke the narrowly scoped QR resolver RPCs. Never expose this key to a
-- browser. Do not grant anon/authenticated access to the internal schema.
GRANT USAGE ON SCHEMA medora TO service_role;
GRANT SELECT ON medora.memberships TO service_role;
GRANT SELECT, INSERT, DELETE ON medora.documents TO service_role;
GRANT EXECUTE ON FUNCTION medora.is_org_member(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION medora.has_org_role(uuid, text[]) TO service_role;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION medora.read_patient_qr_message(text) TO service_role;
GRANT EXECUTE ON FUNCTION medora.is_org_member(uuid) TO medora_app;
GRANT EXECUTE ON FUNCTION medora.has_org_role(uuid, text[]) TO medora_app;

-- Read-only organization metadata. Creation is a separate trusted onboarding
-- operation that creates the organization and its first owner atomically.
GRANT SELECT ON medora.organizations TO medora_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON medora.memberships TO medora_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON medora.appointments TO medora_app;
GRANT SELECT, INSERT, DELETE ON medora.documents TO medora_app;

-- QR claim and message reads are SECURITY DEFINER functions. The application
-- can create/delete a share and revoke a patient session, but cannot rewrite
-- token hashes, expiry, consumption state or counters.
GRANT SELECT, INSERT, DELETE ON medora.qr_shares TO medora_app;
GRANT UPDATE (patient_session_revoked_at) ON medora.qr_shares TO medora_app;
GRANT EXECUTE ON FUNCTION medora.claim_patient_qr(text, text, text) TO medora_app;
GRANT EXECUTE ON FUNCTION medora.read_patient_qr_message(text) TO medora_app;

GRANT SELECT, INSERT ON medora.audit_events TO medora_app;
GRANT USAGE ON SEQUENCE medora.audit_events_id_seq TO medora_app;

GRANT SELECT, INSERT, DELETE ON medora.patient_message_versions TO medora_app;

COMMIT;

-- This grants migration deliberately does not grant schema/table ownership,
-- TRUNCATE, REFERENCES, TRIGGER, CREATE, BYPASSRLS or access to resolver role.
-- RLS policies remain mandatory and are not replaced by SQL grants.
