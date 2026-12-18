-- Avoid evaluating the request-scoped subject setting for every membership_units row.
BEGIN;
DROP POLICY IF EXISTS membership_units_member_read ON medora.membership_units;
CREATE POLICY membership_units_member_read ON medora.membership_units
  FOR SELECT USING (
    user_subject = (SELECT nullif(current_setting('medora.user_subject', true), ''))
    OR medora.has_org_role(organization_id, ARRAY['owner','admin'])
  );
COMMIT;
