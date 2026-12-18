-- Enterprise organization units and department-level data boundaries.
-- Existing tenants remain organization-wide by default. Department scope is
-- opt-in only after all application routes use resolveDepartmentContext().
BEGIN;

ALTER TABLE medora.organizations
  ADD COLUMN IF NOT EXISTS access_scope text NOT NULL DEFAULT 'organization'
  CHECK (access_scope IN ('organization', 'department'));

CREATE TABLE medora.organization_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  unit_code text CHECK (unit_code IS NULL OR length(unit_code) <= 40),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, id),
  UNIQUE (organization_id, unit_code)
);

CREATE TABLE medora.membership_units (
  organization_id uuid NOT NULL,
  department_id uuid NOT NULL,
  user_subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, department_id, user_subject),
  FOREIGN KEY (organization_id, department_id)
    REFERENCES medora.organization_units(organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, user_subject)
    REFERENCES medora.memberships(organization_id, user_subject) ON DELETE CASCADE
);

CREATE INDEX organization_units_org_active_idx
  ON medora.organization_units(organization_id, active);
CREATE INDEX membership_units_subject_idx
  ON medora.membership_units(organization_id, user_subject, department_id);

ALTER TABLE medora.appointments
  ADD COLUMN IF NOT EXISTS department_id uuid;
ALTER TABLE medora.documents
  ADD COLUMN IF NOT EXISTS department_id uuid;
ALTER TABLE medora.qr_shares
  ADD COLUMN IF NOT EXISTS department_id uuid;
ALTER TABLE medora.audit_events
  ADD COLUMN IF NOT EXISTS department_id uuid;

ALTER TABLE medora.appointments
  ADD CONSTRAINT appointments_department_fk
  FOREIGN KEY (organization_id, department_id)
  REFERENCES medora.organization_units(organization_id, id);
ALTER TABLE medora.documents
  ADD CONSTRAINT documents_department_fk
  FOREIGN KEY (organization_id, department_id)
  REFERENCES medora.organization_units(organization_id, id);
ALTER TABLE medora.qr_shares
  ADD CONSTRAINT qr_shares_department_fk
  FOREIGN KEY (organization_id, department_id)
  REFERENCES medora.organization_units(organization_id, id);
ALTER TABLE medora.audit_events
  ADD CONSTRAINT audit_events_department_fk
  FOREIGN KEY (organization_id, department_id)
  REFERENCES medora.organization_units(organization_id, id);

CREATE INDEX appointments_org_department_starts_idx
  ON medora.appointments(organization_id, department_id, starts_at);
CREATE INDEX documents_org_department_created_idx
  ON medora.documents(organization_id, department_id, created_at DESC);
CREATE INDEX qr_shares_org_department_created_idx
  ON medora.qr_shares(organization_id, department_id, created_at DESC);
CREATE INDEX audit_events_org_department_created_idx
  ON medora.audit_events(organization_id, department_id, created_at DESC);

CREATE OR REPLACE FUNCTION medora.has_resource_department_access(
  target_organization uuid,
  target_department uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM medora.memberships m
    JOIN medora.organizations o ON o.id = m.organization_id
    WHERE m.organization_id = target_organization
      AND m.user_subject = nullif(current_setting('medora.user_subject', true), '')
      AND m.status = 'active'
      AND (
        o.access_scope = 'organization'
        OR m.role IN ('owner','admin')
        OR (
          o.access_scope = 'department'
          AND target_department IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM medora.membership_units mu
            JOIN medora.organization_units ou
              ON ou.organization_id = mu.organization_id
             AND ou.id = mu.department_id
            WHERE mu.organization_id = target_organization
              AND mu.department_id = target_department
              AND mu.user_subject = m.user_subject
              AND ou.active = true
          )
        )
      )
  );
$function$;

REVOKE ALL ON FUNCTION medora.has_resource_department_access(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION medora.has_resource_department_access(uuid, uuid)
  TO authenticated, medora_app, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON medora.organization_units TO medora_app, service_role;
GRANT SELECT, INSERT, DELETE ON medora.membership_units TO medora_app, service_role;
GRANT SELECT ON medora.audit_events TO service_role;

ALTER TABLE medora.organization_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.organization_units FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.membership_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.membership_units FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_units_member_read ON medora.organization_units
  FOR SELECT USING (medora.has_resource_department_access(organization_id, id));
CREATE POLICY organization_units_admin_insert ON medora.organization_units
  FOR INSERT WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']));
CREATE POLICY organization_units_admin_update ON medora.organization_units
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin']))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']));

CREATE POLICY membership_units_member_read ON medora.membership_units
  FOR SELECT USING (
    user_subject = nullif(current_setting('medora.user_subject', true), '')
    OR medora.has_org_role(organization_id, ARRAY['owner','admin'])
  );
CREATE POLICY membership_units_admin_insert ON medora.membership_units
  FOR INSERT WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin']));
CREATE POLICY membership_units_admin_delete ON medora.membership_units
  FOR DELETE USING (medora.has_org_role(organization_id, ARRAY['owner','admin']));

-- Restrictive policies are ANDed with existing role-specific permissive
-- policies. They do not broaden any role and enforce department scope even if
-- another permissive policy is accidentally added later.
CREATE POLICY appointments_department_boundary ON medora.appointments
  AS RESTRICTIVE FOR ALL
  USING (medora.has_resource_department_access(organization_id, department_id))
  WITH CHECK (medora.has_resource_department_access(organization_id, department_id));

CREATE POLICY documents_department_boundary ON medora.documents
  AS RESTRICTIVE FOR ALL
  USING (medora.has_resource_department_access(organization_id, department_id))
  WITH CHECK (medora.has_resource_department_access(organization_id, department_id));

CREATE POLICY qr_shares_department_boundary ON medora.qr_shares
  AS RESTRICTIVE FOR ALL
  USING (medora.has_resource_department_access(organization_id, department_id))
  WITH CHECK (medora.has_resource_department_access(organization_id, department_id));

CREATE POLICY audit_events_department_boundary ON medora.audit_events
  AS RESTRICTIVE FOR ALL
  USING (medora.has_resource_department_access(organization_id, department_id))
  WITH CHECK (medora.has_resource_department_access(organization_id, department_id));

COMMIT;

-- IMPORTANT: existing tenants stay organization-wide. Do not switch an
-- organization to access_scope='department' until every API route, background
-- job, storage key, export and audit writer has department-aware authorization.
-- Service-role access bypasses RLS and MUST perform equivalent checks in code.
