-- Improve Sanità360 RLS policy execution and cover QR foreign keys.
-- Internal calendar tables intentionally remain service_role-only; no user policies are added.
BEGIN;

DROP POLICY IF EXISTS appointments_writer_insert ON medora.appointments;
CREATE POLICY appointments_writer_insert ON medora.appointments
  FOR INSERT
  WITH CHECK (
    created_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant'])
  );

DROP POLICY IF EXISTS audit_events_member_insert ON medora.audit_events;
CREATE POLICY audit_events_member_insert ON medora.audit_events
  FOR INSERT
  WITH CHECK (
    medora.is_org_member(organization_id)
    AND actor_subject = (SELECT nullif(current_setting('medora.user_subject', true), ''))
  );

DROP POLICY IF EXISTS documents_uploader_insert ON medora.documents;
CREATE POLICY documents_uploader_insert ON medora.documents
  FOR INSERT
  WITH CHECK (
    uploaded_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant'])
  );

DROP POLICY IF EXISTS patient_message_versions_professional_insert ON medora.patient_message_versions;
CREATE POLICY patient_message_versions_professional_insert ON medora.patient_message_versions
  FOR INSERT
  WITH CHECK (
    approved_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional'])
  );

DROP POLICY IF EXISTS qr_shares_professional_insert ON medora.qr_shares;
CREATE POLICY qr_shares_professional_insert ON medora.qr_shares
  FOR INSERT
  WITH CHECK (
    created_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional'])
  );

CREATE INDEX IF NOT EXISTS qr_shares_org_document_idx
  ON medora.qr_shares (organization_id, document_id);
CREATE INDEX IF NOT EXISTS qr_shares_org_message_version_idx
  ON medora.qr_shares (organization_id, patient_message_version_id);

COMMIT;
