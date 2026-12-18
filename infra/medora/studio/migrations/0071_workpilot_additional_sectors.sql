-- Extend WorkPilot to the additional professional verticals without weakening tenant isolation.
-- Healthcare remains a distinct workspace and does not use the professional CRM sector enum.
BEGIN;

ALTER TABLE medora.organizations DROP CONSTRAINT IF EXISTS organizations_workpilot_sector_check;
ALTER TABLE medora.organizations ADD CONSTRAINT organizations_workpilot_sector_check
  CHECK (sector_id IS NULL OR sector_id IN (
    'health','finance','electric','plumbing','legal','construction','automotive',
    'real_estate','logistics','hospitality','hr','other'
  ));

ALTER TABLE medora.professional_contacts DROP CONSTRAINT IF EXISTS professional_contacts_sector_check;
ALTER TABLE medora.professional_contacts ADD CONSTRAINT professional_contacts_sector_check
  CHECK (sector = ANY (ARRAY[
    'finance','electric','plumbing','legal','construction','automotive',
    'real_estate','logistics','hospitality','hr','other'
  ]::text[]));

ALTER TABLE medora.professional_jobs DROP CONSTRAINT IF EXISTS professional_jobs_sector_check;
ALTER TABLE medora.professional_jobs ADD CONSTRAINT professional_jobs_sector_check
  CHECK (sector = ANY (ARRAY[
    'finance','electric','plumbing','legal','construction','automotive',
    'real_estate','logistics','hospitality','hr','other'
  ]::text[]));

ALTER TABLE medora.professional_quotes DROP CONSTRAINT IF EXISTS professional_quotes_sector_check;
ALTER TABLE medora.professional_quotes ADD CONSTRAINT professional_quotes_sector_check
  CHECK (sector = ANY (ARRAY[
    'finance','electric','plumbing','legal','construction','automotive',
    'real_estate','logistics','hospitality','hr','other'
  ]::text[]));

ALTER TABLE medora.professional_quote_versions DROP CONSTRAINT IF EXISTS professional_quote_versions_sector_check;
ALTER TABLE medora.professional_quote_versions ADD CONSTRAINT professional_quote_versions_sector_check
  CHECK (sector = ANY (ARRAY[
    'finance','electric','plumbing','legal','construction','automotive',
    'real_estate','logistics','hospitality','hr','other'
  ]::text[]));

CREATE OR REPLACE FUNCTION medora.bootstrap_my_workpilot_studio(p_display_name text,p_sector_id text)
RETURNS TABLE (organization_id uuid,display_name text,role text,sector_id text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,medora,auth AS $$
DECLARE v_subject text:=auth.uid()::text; v_owned integer; v_org_id uuid; v_name text:=nullif(btrim(p_display_name),'');
BEGIN
  IF v_subject IS NULL THEN RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE='28000'; END IF;
  IF v_name IS NULL OR char_length(v_name)<2 OR char_length(v_name)>120 THEN
    RAISE EXCEPTION 'Inserisci un nome dello spazio tra 2 e 120 caratteri.' USING ERRCODE='22023';
  END IF;
  IF p_sector_id IS NULL OR p_sector_id NOT IN (
    'health','finance','electric','plumbing','legal','construction','automotive',
    'real_estate','logistics','hospitality','hr','other'
  ) THEN RAISE EXCEPTION 'Settore non valido.' USING ERRCODE='22023'; END IF;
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
     p_sector_id NOT IN (
       'health','finance','electric','plumbing','legal','construction','automotive',
       'real_estate','logistics','hospitality','hr','other'
     ) THEN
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

COMMIT;
