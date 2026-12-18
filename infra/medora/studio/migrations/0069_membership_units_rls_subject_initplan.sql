-- Evaluate the request subject once per statement in the membership_units policy.
BEGIN;
CREATE OR REPLACE FUNCTION medora.current_user_subject()
RETURNS text
LANGUAGE sql
STABLE
SET search_path = pg_catalog, medora
AS $function$
  SELECT nullif(current_setting('medora.user_subject', true), '');
$function$;
GRANT EXECUTE ON FUNCTION medora.current_user_subject() TO authenticated, medora_app, service_role;

DROP POLICY IF EXISTS membership_units_member_read ON medora.membership_units;
CREATE POLICY membership_units_member_read ON medora.membership_units
  FOR SELECT USING (
    user_subject = (SELECT medora.current_user_subject())
    OR medora.has_org_role(organization_id, ARRAY['owner','admin'])
  );
COMMIT;
