ALTER POLICY appointments_writer_insert ON medora.appointments
WITH CHECK (
  created_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
);

ALTER POLICY audit_events_member_insert ON medora.audit_events
WITH CHECK (
  (SELECT medora.is_org_member(organization_id))
  AND actor_subject = (SELECT nullif(current_setting('medora.user_subject', true), ''))
);

ALTER POLICY documents_uploader_insert ON medora.documents
WITH CHECK (
  uploaded_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
);

ALTER POLICY patient_message_versions_professional_insert ON medora.patient_message_versions
WITH CHECK (
  approved_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]))
);

ALTER POLICY qr_shares_professional_insert ON medora.qr_shares
WITH CHECK (
  created_by = (SELECT nullif(current_setting('medora.user_subject', true), ''))
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]))
);
