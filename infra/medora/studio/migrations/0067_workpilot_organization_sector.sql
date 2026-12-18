-- WorkPilot AI: immutable server-side sector per organization.
-- Mixed-sector legacy organizations remain unassigned and fail closed.
BEGIN;
ALTER TABLE medora.organizations ADD COLUMN IF NOT EXISTS sector_id text;
UPDATE medora.organizations AS o
SET sector_id = classified.sector_id
FROM (
  SELECT organization_id,
         CASE WHEN count(DISTINCT sector)=0 THEN 'health'
              WHEN count(DISTINCT sector)=1 THEN min(sector)
              ELSE NULL END AS sector_id
  FROM (
    SELECT organization_id, sector FROM medora.professional_contacts
    UNION ALL SELECT organization_id, sector FROM medora.professional_jobs
    UNION ALL SELECT organization_id, sector FROM medora.professional_quotes
  ) AS existing_records
  GROUP BY organization_id
) AS classified
WHERE o.id=classified.organization_id AND o.sector_id IS NULL;
UPDATE medora.organizations AS o SET sector_id='health'
WHERE o.sector_id IS NULL
  AND NOT EXISTS (SELECT 1 FROM medora.professional_contacts r WHERE r.organization_id=o.id)
  AND NOT EXISTS (SELECT 1 FROM medora.professional_jobs r WHERE r.organization_id=o.id)
  AND NOT EXISTS (SELECT 1 FROM medora.professional_quotes r WHERE r.organization_id=o.id);
ALTER TABLE medora.organizations ADD CONSTRAINT organizations_workpilot_sector_check
  CHECK (sector_id IS NULL OR sector_id IN ('health','finance','electric','plumbing','legal','construction','automotive','other'));
CREATE INDEX IF NOT EXISTS organizations_sector_id_idx ON medora.organizations(sector_id,id);

CREATE OR REPLACE FUNCTION medora.prevent_organization_sector_reassignment()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,medora AS $$
BEGIN
  IF OLD.sector_id IS NOT NULL AND NEW.sector_id IS DISTINCT FROM OLD.sector_id THEN
    RAISE EXCEPTION 'organization sector is immutable' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION medora.prevent_organization_sector_reassignment() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS organizations_sector_immutable ON medora.organizations;
CREATE TRIGGER organizations_sector_immutable BEFORE UPDATE OF sector_id ON medora.organizations
  FOR EACH ROW EXECUTE FUNCTION medora.prevent_organization_sector_reassignment();

CREATE OR REPLACE FUNCTION medora.enforce_professional_record_sector()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,medora AS $$
DECLARE v_sector_id text;
BEGIN
  SELECT sector_id INTO v_sector_id FROM medora.organizations WHERE id=NEW.organization_id;
  IF v_sector_id IS NULL OR NEW.sector IS DISTINCT FROM v_sector_id THEN
    RAISE EXCEPTION 'professional record sector does not match its organization' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION medora.enforce_professional_record_sector() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS professional_contacts_sector_guard ON medora.professional_contacts;
CREATE TRIGGER professional_contacts_sector_guard BEFORE INSERT OR UPDATE OF organization_id,sector ON medora.professional_contacts
  FOR EACH ROW EXECUTE FUNCTION medora.enforce_professional_record_sector();
DROP TRIGGER IF EXISTS professional_jobs_sector_guard ON medora.professional_jobs;
CREATE TRIGGER professional_jobs_sector_guard BEFORE INSERT OR UPDATE OF organization_id,sector ON medora.professional_jobs
  FOR EACH ROW EXECUTE FUNCTION medora.enforce_professional_record_sector();
DROP TRIGGER IF EXISTS professional_quotes_sector_guard ON medora.professional_quotes;
CREATE TRIGGER professional_quotes_sector_guard BEFORE INSERT OR UPDATE OF organization_id,sector ON medora.professional_quotes
  FOR EACH ROW EXECUTE FUNCTION medora.enforce_professional_record_sector();
DROP TRIGGER IF EXISTS professional_quote_versions_sector_guard ON medora.professional_quote_versions;
CREATE TRIGGER professional_quote_versions_sector_guard BEFORE INSERT OR UPDATE OF organization_id,sector ON medora.professional_quote_versions
  FOR EACH ROW EXECUTE FUNCTION medora.enforce_professional_record_sector();

CREATE OR REPLACE FUNCTION medora.list_my_workpilot_studios()
RETURNS TABLE (organization_id uuid,display_name text,role text,sector_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,medora,auth AS $$
  SELECT o.id,o.display_name,m.role,o.sector_id FROM medora.memberships m
  JOIN medora.organizations o ON o.id=m.organization_id
  WHERE m.user_subject=auth.uid()::text AND m.status='active'
  ORDER BY o.display_name,o.id;
$$;

CREATE OR REPLACE FUNCTION medora.bootstrap_my_workpilot_studio(p_display_name text,p_sector_id text)
RETURNS TABLE (organization_id uuid,display_name text,role text,sector_id text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,medora,auth AS $$
DECLARE v_subject text:=auth.uid()::text; v_owned integer; v_org_id uuid; v_name text:=nullif(btrim(p_display_name),'');
BEGIN
  IF v_subject IS NULL THEN RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE='28000'; END IF;
  IF v_name IS NULL OR char_length(v_name)<2 OR char_length(v_name)>120 THEN
    RAISE EXCEPTION 'Inserisci un nome dello spazio tra 2 e 120 caratteri.' USING ERRCODE='22023';
  END IF;
  IF p_sector_id IS NULL OR p_sector_id NOT IN ('health','finance','electric','plumbing','legal','construction','automotive','other') THEN
    RAISE EXCEPTION 'Settore non valido.' USING ERRCODE='22023';
  END IF;
  SELECT count(*) INTO v_owned FROM medora.memberships AS membership
    WHERE membership.user_subject=v_subject AND membership.role='owner' AND membership.status='active';
  IF v_owned>=20 THEN RAISE EXCEPTION 'Hai raggiunto il numero massimo di spazi attivi.' USING ERRCODE='54000'; END IF;
  INSERT INTO medora.organizations(display_name,sector_id) VALUES(v_name,p_sector_id) RETURNING id INTO v_org_id;
  INSERT INTO medora.memberships(organization_id,user_subject,role,status) VALUES(v_org_id,v_subject,'owner','active');
  INSERT INTO medora.audit_events(organization_id,actor_subject,action,resource_type,resource_id,metadata)
    VALUES(v_org_id,v_subject,'studio_created','organization',v_org_id,jsonb_build_object('sector_id',p_sector_id));
  RETURN QUERY SELECT v_org_id,v_name,'owner'::text,p_sector_id;
END; $$;

CREATE OR REPLACE FUNCTION medora.assign_my_studio_sector(p_organization_id uuid,p_sector_id text)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,medora,auth AS $$
DECLARE v_subject text:=auth.uid()::text; v_current text; v_count integer; v_existing text;
BEGIN
  IF v_subject IS NULL OR p_organization_id IS NULL OR p_sector_id IS NULL OR
     p_sector_id NOT IN ('health','finance','electric','plumbing','legal','construction','automotive','other') THEN
    RAISE EXCEPTION 'Richiesta non valida.' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM medora.memberships WHERE organization_id=p_organization_id
      AND user_subject=v_subject AND role='owner' AND status='active') THEN
    RAISE EXCEPTION 'Solo il proprietario può assegnare il settore.' USING ERRCODE='42501';
  END IF;
  SELECT sector_id INTO v_current FROM medora.organizations WHERE id=p_organization_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Spazio non trovato.' USING ERRCODE='P0002'; END IF;
  IF v_current IS NOT NULL THEN
    IF v_current<>p_sector_id THEN RAISE EXCEPTION 'Il settore dello spazio non può essere modificato.' USING ERRCODE='23514'; END IF;
    RETURN true;
  END IF;
  SELECT count(DISTINCT sector),min(sector) INTO v_count,v_existing FROM (
    SELECT sector FROM medora.professional_contacts WHERE organization_id=p_organization_id
    UNION ALL SELECT sector FROM medora.professional_jobs WHERE organization_id=p_organization_id
    UNION ALL SELECT sector FROM medora.professional_quotes WHERE organization_id=p_organization_id
  ) records;
  IF v_count>1 OR (v_count=1 AND v_existing<>p_sector_id) THEN
    RAISE EXCEPTION 'I dati esistenti appartengono a più settori o a un settore diverso. Separare i dati prima di assegnare lo spazio.' USING ERRCODE='23514';
  END IF;
  UPDATE medora.organizations SET sector_id=p_sector_id WHERE id=p_organization_id;
  INSERT INTO medora.audit_events(organization_id,actor_subject,action,resource_type,resource_id,metadata)
    VALUES(p_organization_id,v_subject,'organization_sector_assigned','organization',p_organization_id,jsonb_build_object('sector_id',p_sector_id));
  RETURN true;
END; $$;

-- Keep the existing healthcare bootstrap idempotent for older clients.
CREATE OR REPLACE FUNCTION medora.bootstrap_my_studio(p_display_name text)
RETURNS TABLE (organization_id uuid,display_name text,role text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,medora,auth AS $$
DECLARE v_subject text:=auth.uid()::text; v_total integer; v_active integer; v_org_id uuid;
BEGIN
  IF v_subject IS NULL THEN RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE='28000'; END IF;
  SELECT count(*),count(*) FILTER(WHERE status='active') INTO v_total,v_active
  FROM medora.memberships WHERE user_subject=v_subject;
  IF v_total>0 THEN
    IF v_total=1 AND v_active=1 THEN
      SELECT m.organization_id INTO v_org_id FROM medora.memberships m
      WHERE m.user_subject=v_subject AND m.status='active';
      IF NOT EXISTS(SELECT 1 FROM medora.organizations WHERE id=v_org_id AND sector_id='health') THEN
        RAISE EXCEPTION 'Seleziona uno spazio associato al settore sanitario.' USING ERRCODE='23514';
      END IF;
      RETURN QUERY SELECT o.id,o.display_name,m.role FROM medora.organizations o
        JOIN medora.memberships m ON m.organization_id=o.id
        WHERE o.id=v_org_id AND m.user_subject=v_subject AND m.status='active';
      RETURN;
    END IF;
    RAISE EXCEPTION 'Questo account ha già un invito o più studi associati. Seleziona uno studio o contatta il proprietario.' USING ERRCODE='23505';
  END IF;
  RETURN QUERY SELECT created.organization_id,created.display_name,created.role
    FROM medora.bootstrap_my_workpilot_studio(p_display_name,'health') created;
END; $$;

REVOKE ALL ON FUNCTION medora.list_my_workpilot_studios() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION medora.bootstrap_my_workpilot_studio(text,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION medora.assign_my_studio_sector(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION medora.list_my_workpilot_studios() TO authenticated;
GRANT EXECUTE ON FUNCTION medora.bootstrap_my_workpilot_studio(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION medora.assign_my_studio_sector(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION medora.bootstrap_my_studio(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION medora.bootstrap_my_studio(text) TO authenticated;
COMMIT;
