-- Immutable snapshots for every saved professional quote revision.
BEGIN;

ALTER TABLE medora.professional_quotes
  ADD CONSTRAINT professional_quotes_org_id_unique UNIQUE (organization_id, id);

CREATE TABLE medora.professional_quote_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  quote_id uuid NOT NULL,
  sector text NOT NULL CHECK (sector IN ('finance','electric','plumbing','legal','construction','automotive','other')),
  version_number integer NOT NULL CHECK (version_number > 0),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  created_by text NOT NULL CHECK (length(created_by) BETWEEN 1 AND 255),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT professional_quote_versions_quote_fk
    FOREIGN KEY (organization_id, quote_id)
    REFERENCES medora.professional_quotes(organization_id, id) ON DELETE CASCADE,
  CONSTRAINT professional_quote_versions_number_unique
    UNIQUE (organization_id, quote_id, version_number)
);

CREATE INDEX professional_quote_versions_org_quote_idx
  ON medora.professional_quote_versions(organization_id, quote_id, version_number DESC);

ALTER TABLE medora.professional_quote_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.professional_quote_versions FORCE ROW LEVEL SECURITY;

CREATE POLICY professional_quote_versions_member_read
  ON medora.professional_quote_versions FOR SELECT
  USING (medora.is_org_member(organization_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON medora.professional_quote_versions TO service_role;
GRANT SELECT ON medora.professional_quote_versions TO medora_app;

CREATE FUNCTION medora.capture_professional_quote_version()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  next_version integer;
BEGIN
  SELECT COALESCE(MAX(version_number), 0) + 1
    INTO next_version
    FROM medora.professional_quote_versions
    WHERE organization_id = NEW.organization_id AND quote_id = NEW.id;

  INSERT INTO medora.professional_quote_versions (
    organization_id, quote_id, sector, version_number, snapshot, created_by
  ) VALUES (
    NEW.organization_id, NEW.id, NEW.sector, next_version,
    jsonb_build_object(
      'id', NEW.id,
      'contact_id', NEW.contact_id,
      'sector', NEW.sector,
      'title', NEW.title,
      'lines', NEW.lines,
      'vat_rate', NEW.vat_rate,
      'subtotal', NEW.subtotal,
      'vat', NEW.vat,
      'total', NEW.total,
      'currency', NEW.currency,
      'status', NEW.status
    ),
    NEW.updated_by
  );
  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION medora.capture_professional_quote_version() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER professional_quotes_capture_version
  AFTER INSERT OR UPDATE OF contact_id, sector, title, lines, vat_rate, subtotal, vat, total, currency, status
  ON medora.professional_quotes
  FOR EACH ROW EXECUTE FUNCTION medora.capture_professional_quote_version();

COMMENT ON TABLE medora.professional_quote_versions IS
  'Append-only snapshots of saved quote revisions. Snapshots are retained with the parent quote and are readable only within the organization.';

COMMIT;
