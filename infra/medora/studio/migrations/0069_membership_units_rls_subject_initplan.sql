-- Evaluate the request subject once per statement in the membership_units policy.
BEGIN;
DROP POLICY IF EXISTS membership_units_member_read ON medora.membership_units;
CREATE POLICY membership_units_member_read ON medora.membership_units
  FOR SELECT USING (
    user_subject = (SELECT medora.current_user_subject())
    OR medora.has_org_role(organization_id, ARRAY['owner','admin'])
  );
COMMIT;
