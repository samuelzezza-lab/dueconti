-- Professional CRM for non-health sectors. Keep clinical/patient records out of this module.
BEGIN;

CREATE TABLE medora.professional_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  sector text NOT NULL CHECK (sector IN ('finance','electric','plumbing','legal','construction','automotive','other')),
  display_name text NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 160),
  company text CHECK (company IS NULL OR length(company) <= 160),
  email text CHECK (email IS NULL OR (length(email) <= 254 AND email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  phone text CHECK (phone IS NULL OR length(phone) <= 40),
  created_by text NOT NULL CHECK (length(created_by) BETWEEN 1 AND 255),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, id)
);

CREATE INDEX professional_contacts_org_name_idx
  ON medora.professional_contacts(organization_id, display_name);

CREATE TABLE medora.professional_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  contact_id uuid,
  sector text NOT NULL CHECK (sector IN ('finance','electric','plumbing','legal','construction','automotive','other')),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 180),
  description text CHECK (description IS NULL OR length(description) <= 4000),
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned','in_progress','waiting','completed','cancelled')),
  due_on date,
  amount numeric(12,2) CHECK (amount IS NULL OR amount >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (currency IN ('EUR','USD','GBP','CHF')),
  created_by text NOT NULL CHECK (length(created_by) BETWEEN 1 AND 255),
  updated_by text NOT NULL CHECK (length(updated_by) BETWEEN 1 AND 255),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (organization_id, contact_id)
    REFERENCES medora.professional_contacts(organization_id, id) ON DELETE SET NULL (contact_id)
);

CREATE INDEX professional_jobs_org_updated_idx
  ON medora.professional_jobs(organization_id, updated_at DESC);
CREATE INDEX professional_jobs_org_status_due_idx
  ON medora.professional_jobs(organization_id, status, due_on);

ALTER TABLE medora.professional_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.professional_contacts FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.professional_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.professional_jobs FORCE ROW LEVEL SECURITY;

CREATE POLICY professional_contacts_member_read ON medora.professional_contacts
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY professional_contacts_staff_insert ON medora.professional_contacts
  FOR INSERT WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));
CREATE POLICY professional_contacts_staff_update ON medora.professional_contacts
  FOR UPDATE USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));
CREATE POLICY professional_contacts_manager_delete ON medora.professional_contacts
  FOR DELETE USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]));

CREATE POLICY professional_jobs_member_read ON medora.professional_jobs
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY professional_jobs_staff_insert ON medora.professional_jobs
  FOR INSERT WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));
CREATE POLICY professional_jobs_staff_update ON medora.professional_jobs
  FOR UPDATE USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));
CREATE POLICY professional_jobs_manager_delete ON medora.professional_jobs
  FOR DELETE USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]));

GRANT SELECT, INSERT, UPDATE, DELETE ON medora.professional_contacts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON medora.professional_jobs TO service_role;
GRANT SELECT ON medora.professional_contacts, medora.professional_jobs TO medora_app;

COMMENT ON TABLE medora.professional_contacts IS
  'Basic business contacts for non-health professional sectors only. Never store patient data or clinical information.';
COMMENT ON TABLE medora.professional_jobs IS
  'Operational work tracking for non-health sectors. Do not store special-category personal data or clinical records.';

COMMIT;
