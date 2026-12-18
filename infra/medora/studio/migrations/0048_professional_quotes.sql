-- Persisted professional quotes linked to non-health CRM contacts.
BEGIN;

CREATE TABLE medora.professional_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  contact_id uuid,
  sector text NOT NULL CHECK (sector IN ('finance','electric','plumbing','legal','construction','automotive','other')),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 100),
  lines jsonb NOT NULL CHECK (
    jsonb_typeof(lines) = 'array'
    AND jsonb_array_length(lines) BETWEEN 1 AND 50
  ),
  vat_rate numeric(5,2) NOT NULL CHECK (vat_rate BETWEEN 0 AND 100),
  subtotal numeric(14,2) NOT NULL CHECK (subtotal >= 0),
  vat numeric(14,2) NOT NULL CHECK (vat >= 0),
  total numeric(14,2) NOT NULL CHECK (total >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (currency IN ('EUR','USD','GBP','CHF')),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','sent','accepted','rejected')),
  created_by text NOT NULL CHECK (length(created_by) BETWEEN 1 AND 255),
  updated_by text NOT NULL CHECK (length(updated_by) BETWEEN 1 AND 255),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (organization_id, contact_id)
    REFERENCES medora.professional_contacts(organization_id, id) ON DELETE SET NULL (contact_id)
);

CREATE INDEX professional_quotes_org_updated_idx
  ON medora.professional_quotes(organization_id, updated_at DESC);
CREATE INDEX professional_quotes_org_contact_idx
  ON medora.professional_quotes(organization_id, contact_id, created_at DESC);
CREATE INDEX professional_quotes_org_sector_status_idx
  ON medora.professional_quotes(organization_id, sector, status);

ALTER TABLE medora.professional_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.professional_quotes FORCE ROW LEVEL SECURITY;

CREATE POLICY professional_quotes_member_read ON medora.professional_quotes
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY professional_quotes_staff_insert ON medora.professional_quotes
  FOR INSERT WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));
CREATE POLICY professional_quotes_staff_update ON medora.professional_quotes
  FOR UPDATE USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));
CREATE POLICY professional_quotes_manager_delete ON medora.professional_quotes
  FOR DELETE USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]));

GRANT SELECT, INSERT, UPDATE, DELETE ON medora.professional_quotes TO service_role;
GRANT SELECT ON medora.professional_quotes TO medora_app;

COMMENT ON TABLE medora.professional_quotes IS
  'Non-health professional quote drafts. Amounts are recalculated server-side; tax treatment requires professional verification.';

COMMIT;
