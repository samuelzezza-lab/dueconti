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
ROLLBACK;
