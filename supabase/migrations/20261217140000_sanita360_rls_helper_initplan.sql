CREATE OR REPLACE FUNCTION medora.has_org_role(target_org uuid, allowed_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'medora'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM medora.memberships m
    WHERE m.organization_id = target_org
      AND m.user_subject = (SELECT nullif(current_setting('medora.user_subject', true), ''))
      AND m.status = 'active'
      AND m.role = ANY(allowed_roles)
  );
$function$;

CREATE OR REPLACE FUNCTION medora.is_org_member(target_org uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'medora'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM medora.memberships m
    WHERE m.organization_id = target_org
      AND m.user_subject = (SELECT nullif(current_setting('medora.user_subject', true), ''))
      AND m.status = 'active'
  );
$function$;
