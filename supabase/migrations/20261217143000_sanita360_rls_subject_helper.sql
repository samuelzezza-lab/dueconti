CREATE OR REPLACE FUNCTION medora.current_user_subject()
RETURNS text
LANGUAGE sql
STABLE
SET search_path TO 'pg_catalog', 'medora'
AS $function$
  SELECT nullif(current_setting('medora.user_subject', true), '');
$function$;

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
      AND m.user_subject = (SELECT medora.current_user_subject())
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
      AND m.user_subject = (SELECT medora.current_user_subject())
      AND m.status = 'active'
  );
$function$;

ALTER POLICY appointments_writer_insert ON medora.appointments
WITH CHECK (
  created_by = (SELECT medora.current_user_subject())
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
);

ALTER POLICY audit_events_member_insert ON medora.audit_events
WITH CHECK (
  (SELECT medora.is_org_member(organization_id))
  AND actor_subject = (SELECT medora.current_user_subject())
);

ALTER POLICY documents_uploader_insert ON medora.documents
WITH CHECK (
  uploaded_by = (SELECT medora.current_user_subject())
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
);

ALTER POLICY patient_message_versions_professional_insert ON medora.patient_message_versions
WITH CHECK (
  approved_by = (SELECT medora.current_user_subject())
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]))
);

ALTER POLICY qr_shares_professional_insert ON medora.qr_shares
WITH CHECK (
  created_by = (SELECT medora.current_user_subject())
  AND (SELECT medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]))
);