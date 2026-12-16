-- MEDORA STUDIO — prevent accidental removal/demotion of the final active owner.
-- Draft migration only. Apply only after review against the selected PostgreSQL
-- provider and after integration tests in a disposable, dedicated database.

BEGIN;

CREATE OR REPLACE FUNCTION medora.prevent_last_active_owner_removal()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $$
DECLARE
  remaining_owners integer;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.role <> 'owner' OR OLD.status <> 'active' THEN
      RETURN NEW;
    END IF;
    IF NEW.organization_id = OLD.organization_id
       AND NEW.role = 'owner'
       AND NEW.status = 'active' THEN
      RETURN NEW;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.role <> 'owner' OR OLD.status <> 'active' THEN
      RETURN OLD;
    END IF;
  END IF;

  -- Serialize owner changes per organization to avoid two concurrent requests
  -- both observing the other owner and leaving the organization ownerless.
  PERFORM pg_advisory_xact_lock(hashtextextended(OLD.organization_id::text, 0));

  SELECT count(*) INTO remaining_owners
  FROM medora.memberships
  WHERE organization_id = OLD.organization_id
    AND role = 'owner'
    AND status = 'active'
    AND user_subject <> OLD.user_subject;

  IF remaining_owners = 0 THEN
    RAISE EXCEPTION 'An organization must retain at least one active owner'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER memberships_keep_active_owner
  BEFORE UPDATE OF organization_id, role, status OR DELETE
  ON medora.memberships
  FOR EACH ROW
  EXECUTE FUNCTION medora.prevent_last_active_owner_removal();

COMMIT;
