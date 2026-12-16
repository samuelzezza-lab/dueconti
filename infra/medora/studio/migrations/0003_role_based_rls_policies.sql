-- Enforce Medora role permissions at the database boundary as defense in depth.
-- DRAFT ONLY: review with the selected provider and run cross-role tests before use.
BEGIN;

DROP POLICY IF EXISTS appointments_member_all ON medora.appointments;
CREATE POLICY appointments_member_select ON medora.appointments
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY appointments_writer_insert ON medora.appointments
  FOR INSERT
  WITH CHECK (
    created_by = nullif(current_setting('medora.user_subject', true), '')
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant'])
  );
CREATE POLICY appointments_writer_update ON medora.appointments
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']))
  WITH CHECK (
    uploaded_by = nullif(current_setting('medora.user_subject', true), '')
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant'])
  );
CREATE POLICY appointments_writer_delete ON medora.appointments
  FOR DELETE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']));

DROP POLICY IF EXISTS documents_member_all ON medora.documents;
CREATE POLICY documents_member_select ON medora.documents
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY documents_uploader_insert ON medora.documents
  FOR INSERT
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']));
CREATE POLICY documents_editor_update ON medora.documents
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']))
  WITH CHECK (
    created_by = nullif(current_setting('medora.user_subject', true), '')
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional'])
  );
CREATE POLICY documents_editor_delete ON medora.documents
  FOR DELETE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));

DROP POLICY IF EXISTS qr_shares_member_all ON medora.qr_shares;
CREATE POLICY qr_shares_professional_select ON medora.qr_shares
  FOR SELECT
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));
CREATE POLICY qr_shares_professional_insert ON medora.qr_shares
  FOR INSERT
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));
CREATE POLICY qr_shares_professional_update ON medora.qr_shares
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));
CREATE POLICY qr_shares_professional_delete ON medora.qr_shares
  FOR DELETE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));

DROP POLICY IF EXISTS audit_events_member_select ON medora.audit_events;
CREATE POLICY audit_events_admin_select ON medora.audit_events
  FOR SELECT
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin']));

COMMIT;

-- Role matrix: assistants may read/upload documents and manage appointments,
-- but cannot delete documents, create/revoke patient QR shares, or read audit
-- logs. Read-only members cannot mutate appointments, documents or QR shares.
-- The API must still call authorizeMedora() for every request.
