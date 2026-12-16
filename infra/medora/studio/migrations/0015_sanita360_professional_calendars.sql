BEGIN;

CREATE OR REPLACE FUNCTION medora.list_my_studio_professionals(p_organization_id uuid)
RETURNS TABLE(user_subject text, email text, role text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;

  SELECT m.role INTO v_role
  FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject
    AND m.status = 'active';

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Studio non accessibile.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT m.user_subject,
         COALESCE(u.email, 'Professionista'),
         m.role
  FROM medora.memberships AS m
  LEFT JOIN auth.users AS u ON u.id::text = m.user_subject
  WHERE m.organization_id = p_organization_id
    AND m.status = 'active'
    AND (v_role <> 'professional' OR m.user_subject = v_subject)
  ORDER BY CASE m.role
    WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 WHEN 'professional' THEN 3
    WHEN 'assistant' THEN 4 ELSE 5 END, COALESCE(u.email, m.user_subject);
END;
$function$;

REVOKE ALL ON FUNCTION medora.list_my_studio_professionals(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION medora.list_my_studio_professionals(uuid) TO authenticated, service_role;

COMMIT;