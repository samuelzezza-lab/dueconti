-- Permit only the trusted server service_role to advance the antivirus state.
-- The application role and authenticated users must never mark a document clean.
BEGIN;

REVOKE UPDATE ON TABLE medora.documents FROM PUBLIC, anon, authenticated, medora_app;
REVOKE UPDATE (scan_status) ON TABLE medora.documents FROM PUBLIC, anon, authenticated, medora_app;
REVOKE UPDATE ON TABLE medora.documents FROM service_role;
GRANT UPDATE (scan_status) ON TABLE medora.documents TO service_role;

COMMIT;
