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
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']));
CREATE POLICY appointments_writer_delete ON medora.appointments
  FOR DELETE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']));

CREATE OR REPLACE FUNCTION medora.guard_appointment_identity_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $$
BEGIN
  IF NEW.organization_id IS DISTINCT FROM OLD.organization_id
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Tenant, autore e data di creazione dell’appuntamento non sono modificabili.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION medora.guard_appointment_identity_fields() FROM PUBLIC;

CREATE TRIGGER appointments_identity_fields_immutable
  BEFORE UPDATE ON medora.appointments
  FOR EACH ROW EXECUTE FUNCTION medora.guard_appointment_identity_fields();

DROP POLICY IF EXISTS documents_member_all ON medora.documents;
CREATE POLICY documents_member_select ON medora.documents
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY documents_uploader_insert ON medora.documents
  FOR INSERT
  WITH CHECK (
    uploaded_by = nullif(current_setting('medora.user_subject', true), '')
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant'])
  );
CREATE POLICY documents_editor_update ON medora.documents
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));
CREATE POLICY documents_editor_delete ON medora.documents
  FOR DELETE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));

DROP POLICY IF EXISTS qr_shares_member_all ON medora.qr_shares;
CREATE POLICY qr_shares_professional_select ON medora.qr_shares
  FOR SELECT
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']));
CREATE POLICY qr_shares_professional_insert ON medora.qr_shares
  FOR INSERT
  WITH CHECK (
    created_by = nullif(current_setting('medora.user_subject', true), '')
    AND medora.has_org_role(organization_id, ARRAY['owner','admin','professional'])
  );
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

-- Assistants may read/upload documents and manage appointments, but cannot
-- delete documents, create/revoke patient QR shares, or read audit logs.
-- Read-only members cannot mutate appointments, documents or QR shares.
-- The application role has no UPDATE grant on documents: scan_status is owned
-- by a future isolated scanning service, never by the normal web application.
-- The API must still call authorizeMedora() for every request.
