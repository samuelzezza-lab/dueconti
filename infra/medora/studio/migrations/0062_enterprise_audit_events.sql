-- Append-only audit records for enterprise department and membership changes.
BEGIN;

CREATE OR REPLACE FUNCTION medora.audit_enterprise_unit_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_actor text := nullif(current_setting('medora.user_subject', true), '');
  v_org uuid;
  v_unit uuid;
  v_action text;
  v_code text;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Verified actor context is required for enterprise administration.'
      USING ERRCODE = '28000';
  END IF;

  IF TG_TABLE_NAME = 'organization_units' THEN
    v_org := COALESCE(NEW.organization_id, OLD.organization_id);
    v_unit := COALESCE(NEW.id, OLD.id);
    v_code := COALESCE(NEW.unit_code, OLD.unit_code);
    v_action := CASE TG_OP
      WHEN 'INSERT' THEN 'department_created'
      WHEN 'UPDATE' THEN 'department_updated'
      ELSE 'department_changed'
    END;
    INSERT INTO medora.audit_events (
      organization_id, department_id, actor_subject, action, resource_type, resource_id, metadata
    ) VALUES (
      v_org, v_unit, v_actor, v_action, 'department', v_unit,
      jsonb_build_object('operation', lower(TG_OP), 'unit_code', v_code)
    );
  ELSE
    IF TG_OP = 'DELETE' THEN
      v_org := OLD.organization_id;
      v_unit := OLD.department_id;
    ELSE
      v_org := NEW.organization_id;
      v_unit := NEW.department_id;
    END IF;
    v_action := CASE TG_OP
      WHEN 'INSERT' THEN 'department_membership_assigned'
      WHEN 'DELETE' THEN 'department_membership_revoked'
      ELSE 'department_membership_changed'
    END;
    INSERT INTO medora.audit_events (
      organization_id, department_id, actor_subject, action, resource_type, resource_id, metadata
    ) VALUES (
      v_org, v_unit, v_actor, v_action, 'department_membership', v_unit,
      jsonb_build_object('operation', lower(TG_OP))
    );
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION medora.audit_enterprise_unit_change() FROM PUBLIC;

CREATE TRIGGER organization_units_audit_insert_update
  AFTER INSERT OR UPDATE ON medora.organization_units
  FOR EACH ROW EXECUTE FUNCTION medora.audit_enterprise_unit_change();

CREATE TRIGGER membership_units_audit_insert_delete
  AFTER INSERT OR DELETE ON medora.membership_units
  FOR EACH ROW EXECUTE FUNCTION medora.audit_enterprise_unit_change();

COMMIT;
