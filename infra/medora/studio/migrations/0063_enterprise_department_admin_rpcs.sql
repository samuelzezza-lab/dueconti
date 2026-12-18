-- Trusted server RPCs for enterprise department lifecycle and membership.
BEGIN;

CREATE OR REPLACE FUNCTION medora.create_organization_unit(
  p_organization_id uuid,
  p_name text,
  p_unit_code text,
  p_actor_subject text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_id uuid;
BEGIN
  IF p_actor_subject IS NULL OR length(btrim(p_actor_subject)) = 0 THEN
    RAISE EXCEPTION 'Verified actor is required.' USING ERRCODE = '28000';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships
    WHERE organization_id = p_organization_id
      AND user_subject = p_actor_subject
      AND status = 'active'
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Department administration is not authorized.' USING ERRCODE = '42501';
  END IF;
  PERFORM set_config('medora.user_subject', p_actor_subject, true);
  INSERT INTO medora.organization_units (organization_id, name, unit_code)
  VALUES (p_organization_id, btrim(p_name), nullif(btrim(p_unit_code), ''))
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.assign_organization_unit_member(
  p_organization_id uuid,
  p_department_id uuid,
  p_user_subject text,
  p_actor_subject text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
BEGIN
  IF p_actor_subject IS NULL OR length(btrim(p_actor_subject)) = 0
     OR p_user_subject IS NULL OR length(btrim(p_user_subject)) = 0 THEN
    RAISE EXCEPTION 'Verified actor and member are required.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships
    WHERE organization_id = p_organization_id
      AND user_subject = p_actor_subject
      AND status = 'active'
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Department administration is not authorized.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships
    WHERE organization_id = p_organization_id
      AND user_subject = p_user_subject
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Target user is not an active member of this organization.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.organization_units
    WHERE organization_id = p_organization_id
      AND id = p_department_id AND active = true
  ) THEN
    RAISE EXCEPTION 'Department is not active in this organization.' USING ERRCODE = '22023';
  END IF;
  PERFORM set_config('medora.user_subject', p_actor_subject, true);
  INSERT INTO medora.membership_units (organization_id, department_id, user_subject)
  VALUES (p_organization_id, p_department_id, p_user_subject)
  ON CONFLICT DO NOTHING;
  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.revoke_organization_unit_member(
  p_organization_id uuid,
  p_department_id uuid,
  p_user_subject text,
  p_actor_subject text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_deleted integer;
BEGIN
  IF p_actor_subject IS NULL OR length(btrim(p_actor_subject)) = 0
     OR p_user_subject IS NULL OR length(btrim(p_user_subject)) = 0 THEN
    RAISE EXCEPTION 'Verified actor and member are required.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships
    WHERE organization_id = p_organization_id
      AND user_subject = p_actor_subject
      AND status = 'active'
      AND role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Department administration is not authorized.' USING ERRCODE = '42501';
  END IF;
  PERFORM set_config('medora.user_subject', p_actor_subject, true);
  DELETE FROM medora.membership_units
  WHERE organization_id = p_organization_id
    AND department_id = p_department_id
    AND user_subject = p_user_subject;
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted = 1;
END;
$function$;

REVOKE ALL ON FUNCTION medora.create_organization_unit(uuid,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION medora.assign_organization_unit_member(uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION medora.revoke_organization_unit_member(uuid,uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.create_organization_unit(uuid,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION medora.assign_organization_unit_member(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION medora.revoke_organization_unit_member(uuid,uuid,text,text) TO service_role;

COMMIT;
