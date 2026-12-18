-- Verifies that the organization sector is authoritative even for service-role writes.
BEGIN;
INSERT INTO medora.organizations(id,display_name,sector_id) VALUES
 ('55555555-5555-4555-8555-555555555555','Finance boundary test','finance'),
 ('66666666-6666-4666-8666-666666666666','Unassigned boundary test',NULL);

DO $sector_boundary$
BEGIN
  BEGIN
    INSERT INTO medora.professional_contacts(organization_id,sector,display_name,created_by)
    VALUES('55555555-5555-4555-8555-555555555555','electric','Wrong sector','sector-test');
    RAISE EXCEPTION 'Cross-sector contact insert unexpectedly succeeded';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO medora.professional_contacts(organization_id,sector,display_name,created_by)
    VALUES('66666666-6666-4666-8666-666666666666','finance','Unassigned organization','sector-test');
    RAISE EXCEPTION 'Unassigned organization accepted a professional record';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE medora.organizations SET sector_id='electric'
    WHERE id='55555555-5555-4555-8555-555555555555';
    RAISE EXCEPTION 'Organization sector reassignment unexpectedly succeeded';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END;
$sector_boundary$;

INSERT INTO medora.professional_contacts(organization_id,sector,display_name,created_by)
VALUES('55555555-5555-4555-8555-555555555555','finance','Correct sector','sector-test');

-- Every newly selectable sector must work across the persistent CRM records.
DO $additional_sectors$
DECLARE
  v_sector text;
  v_org uuid;
  v_contact uuid;
  v_quote uuid;
BEGIN
  FOR v_sector IN SELECT unnest(ARRAY['real_estate','logistics','hospitality','hr']::text[]) LOOP
    v_org := gen_random_uuid();
    INSERT INTO medora.organizations(id,display_name,sector_id)
      VALUES(v_org,'Synthetic sector test '||v_sector,v_sector);
    INSERT INTO medora.professional_contacts(organization_id,sector,display_name,created_by)
      VALUES(v_org,v_sector,'Synthetic contact','sector-test') RETURNING id INTO v_contact;
    INSERT INTO medora.professional_jobs(organization_id,contact_id,sector,title,created_by,updated_by)
      VALUES(v_org,v_contact,v_sector,'Synthetic job','sector-test','sector-test');
    INSERT INTO medora.professional_quotes(
      organization_id,contact_id,sector,title,lines,vat_rate,subtotal,vat,total,created_by,updated_by
    ) VALUES(
      v_org,v_contact,v_sector,'Synthetic quote',
      '[{"description":"Synthetic line","quantity":1,"unitPrice":0,"total":0}]'::jsonb,
      0,0,0,0,'sector-test','sector-test'
    ) RETURNING id INTO v_quote;
    IF NOT EXISTS (
      SELECT 1 FROM medora.professional_quote_versions
      WHERE organization_id=v_org AND quote_id=v_quote AND sector=v_sector
    ) THEN
      RAISE EXCEPTION 'Quote version did not inherit sector %',v_sector;
    END IF;
  END LOOP;
END;
$additional_sectors$;

ROLLBACK;
