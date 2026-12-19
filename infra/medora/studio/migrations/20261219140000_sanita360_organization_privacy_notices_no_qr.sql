-- Store the controller's approved privacy notice for the clinician-managed PDF workflow.
-- This does not enable patient QR or any automatic sharing.
BEGIN;
CREATE TABLE IF NOT EXISTS medora.organization_patient_notices (
  organization_id uuid PRIMARY KEY REFERENCES medora.organizations(id) ON DELETE CASCADE,
  version text NOT NULL CHECK (version ~ '^[a-f0-9]{64}$'),
  controller_name text NOT NULL CHECK (length(controller_name) BETWEEN 2 AND 200),
  contact text NOT NULL CHECK (length(contact) BETWEEN 5 AND 300),
  notice_text text NOT NULL CHECK (length(notice_text) BETWEEN 100 AND 12000),
  updated_by text NOT NULL CHECK (length(updated_by) BETWEEN 1 AND 255),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE medora.organization_patient_notices IS
 'One approved privacy notice per healthcare organization; version is SHA-256 of normalized fields.';
ALTER TABLE medora.organization_patient_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.organization_patient_notices FORCE ROW LEVEL SECURITY;
DO $policies$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='medora' AND tablename='organization_patient_notices' AND policyname='organization_patient_notice_member_read') THEN
  CREATE POLICY organization_patient_notice_member_read ON medora.organization_patient_notices FOR SELECT USING (medora.is_org_member(organization_id));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='medora' AND tablename='organization_patient_notices' AND policyname='organization_patient_notice_admin_insert') THEN
  CREATE POLICY organization_patient_notice_admin_insert ON medora.organization_patient_notices FOR INSERT WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']::text[]));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='medora' AND tablename='organization_patient_notices' AND policyname='organization_patient_notice_admin_update') THEN
  CREATE POLICY organization_patient_notice_admin_update ON medora.organization_patient_notices FOR UPDATE USING (medora.has_org_role(organization_id, ARRAY['owner','admin']::text[])) WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']::text[]));
 END IF;
END
$policies$;
GRANT SELECT, INSERT, UPDATE ON medora.organization_patient_notices TO service_role;
CREATE OR REPLACE FUNCTION medora.save_organization_patient_notice(
 p_organization_id uuid,p_actor_subject text,p_version text,p_controller_name text,p_contact text,p_notice_text text
)
RETURNS TABLE(version text,controller_name text,contact text,notice_text text,updated_at timestamptz)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,medora
AS $function$
DECLARE selected_role text; saved medora.organization_patient_notices%ROWTYPE;
BEGIN
 IF p_version IS NULL OR NOT (p_version ~ '^[a-f0-9]{64}$')
 OR p_controller_name IS NULL OR length(btrim(p_controller_name)) NOT BETWEEN 2 AND 200
 OR p_contact IS NULL OR length(btrim(p_contact)) NOT BETWEEN 5 AND 300
 OR p_notice_text IS NULL OR length(btrim(p_notice_text)) NOT BETWEEN 100 AND 12000
 OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255
 THEN RAISE EXCEPTION 'Dati dell’informativa non validi' USING ERRCODE='22023'; END IF;
 SELECT m.role INTO selected_role FROM medora.memberships m
 WHERE m.organization_id=p_organization_id AND m.user_subject=p_actor_subject AND m.status='active';
 IF selected_role IS NULL OR selected_role NOT IN ('owner','admin') THEN
  RAISE EXCEPTION 'Solo proprietario o amministratore può modificare l’informativa' USING ERRCODE='42501';
 END IF;
 INSERT INTO medora.organization_patient_notices(organization_id,version,controller_name,contact,notice_text,updated_by,updated_at)
 VALUES(p_organization_id,p_version,btrim(p_controller_name),btrim(p_contact),btrim(p_notice_text),p_actor_subject,clock_timestamp())
 ON CONFLICT(organization_id) DO UPDATE SET version=EXCLUDED.version,controller_name=EXCLUDED.controller_name,
 contact=EXCLUDED.contact,notice_text=EXCLUDED.notice_text,updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at
 RETURNING * INTO saved;
 INSERT INTO medora.audit_events(organization_id,actor_subject,action,resource_type,resource_id,metadata)
 VALUES(p_organization_id,p_actor_subject,'patient_privacy_notice_updated','privacy_notice',NULL,
 jsonb_build_object('notice_version',saved.version,'updated_at',saved.updated_at));
 RETURN QUERY SELECT saved.version,saved.controller_name,saved.contact,saved.notice_text,saved.updated_at;
END;
$function$;
REVOKE ALL ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text) FROM PUBLIC,anon,authenticated,medora_app;
GRANT EXECUTE ON FUNCTION medora.save_organization_patient_notice(uuid,text,text,text,text,text) TO service_role;
COMMIT;