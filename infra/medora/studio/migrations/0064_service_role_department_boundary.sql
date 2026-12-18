-- Service-role routes must explicitly enforce the same department boundary as RLS.
-- The service_role key bypasses RLS, so every sensitive route must call this RPC
-- before reading/writing a department-scoped resource.
BEGIN;

CREATE OR REPLACE FUNCTION medora.can_access_resource_department(
  p_organization_id uuid,
  p_department_id uuid,
  p_user_subject text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
  SELECT COALESCE((
    SELECT
      CASE
        WHEN o.access_scope = 'organization' THEN true
        WHEN o.access_scope = 'department'
          AND m.role IN ('owner', 'admin') THEN true
        WHEN o.access_scope = 'department'
          AND p_department_id IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM medora.membership_units mu
            JOIN medora.organization_units ou
              ON ou.organization_id = mu.organization_id
             AND ou.id = mu.department_id
            WHERE mu.organization_id = p_organization_id
              AND mu.department_id = p_department_id
              AND mu.user_subject = p_user_subject
              AND ou.active = true
          ) THEN true
        ELSE false
      END
    FROM medora.organizations o
    JOIN medora.memberships m
      ON m.organization_id = o.id
     AND m.user_subject = p_user_subject
     AND m.status = 'active'
    WHERE o.id = p_organization_id
  ), false);
$function$;

REVOKE ALL ON FUNCTION medora.can_access_resource_department(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION medora.can_access_resource_department(uuid, uuid, text) TO service_role;

COMMIT;
