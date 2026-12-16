-- Prevent concurrent removal or demotion of the final active owner.
-- DRAFT ONLY: apply only after review against the selected PostgreSQL provider.
BEGIN;

CREATE OR REPLACE FUNCTION medora.prevent_last_active_owner_removal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $$
DECLARE
  remaining_owners integer;
BEGIN
  IF OLD.role = 'owner'
     AND OLD.status = 'active'
     AND (
       TG_OP = 'DELETE'
       OR NEW.role <> 'owner'
       OR NEW.status <> 'active'
     )
  THEN
    -- Serialize owner-removal attempts for this organization without requiring
    -- the application role to have UPDATE privileges on the organization row.
    PERFORM pg_advisory_xact_lock(hashtextextended(OLD.organization_id::text, 0));

    SELECT count(*)
      INTO remaining_owners
      FROM medora.memberships
      WHERE organization_id = OLD.organization_id
        AND role = 'owner'
        AND status = 'active'
        AND user_subject <> OLD.user_subject;

    IF remaining_owners = 0 THEN
      RAISE EXCEPTION 'Non è possibile rimuovere o disattivare l’ultimo proprietario attivo dello studio.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION medora.prevent_last_active_owner_removal() FROM PUBLIC;

CREATE TRIGGER memberships_prevent_last_owner_removal
  BEFORE UPDATE OF role, status OR DELETE
  ON medora.memberships
  FOR EACH ROW
  EXECUTE FUNCTION medora.prevent_last_active_owner_removal();

COMMIT;

-- This migration is not applied to any database. Verify behavior with
-- concurrent transaction tests before production use.
