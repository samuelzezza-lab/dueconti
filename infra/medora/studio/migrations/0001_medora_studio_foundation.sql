-- MEDORA STUDIO — schema foundation (DRAFT, NOT DEPLOYED)
-- Apply only to a brand-new, dedicated Medora Studio database after provider,
-- DPA, identity and security review. Never run against legacy Samuel databases.
-- All tenant context is set by the trusted API inside each DB transaction:
-- SET LOCAL medora.user_subject = '<verified OIDC subject>';
-- SET LOCAL medora.organization_id = '<authorized organization UUID>';
-- The API must derive both values from the verified session, never request JSON.

BEGIN;

CREATE SCHEMA IF NOT EXISTS medora;

CREATE TABLE medora.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE medora.memberships (
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  user_subject text NOT NULL CHECK (length(user_subject) BETWEEN 1 AND 255),
  role text NOT NULL CHECK (role IN ('owner','admin','professional','assistant','read_only')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, user_subject)
);

CREATE INDEX memberships_user_subject_idx ON medora.memberships(user_subject);

-- The SECURITY DEFINER helpers have a fixed search_path and expose only boolean
-- membership/role checks. The application still performs resource/action checks.
CREATE OR REPLACE FUNCTION medora.is_org_member(target_org uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $$
  SELECT EXISTS (
    SELECT 1 FROM medora.memberships m
    WHERE m.organization_id = target_org
      AND m.user_subject = nullif(current_setting('medora.user_subject', true), '')
      AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION medora.has_org_role(target_org uuid, allowed_roles text[])
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $$
  SELECT EXISTS (
    SELECT 1 FROM medora.memberships m
    WHERE m.organization_id = target_org
      AND m.user_subject = nullif(current_setting('medora.user_subject', true), '')
      AND m.status = 'active'
      AND m.role = ANY(allowed_roles)
  );
$$;

REVOKE ALL ON FUNCTION medora.is_org_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION medora.has_org_role(uuid, text[]) FROM PUBLIC;
-- No PUBLIC grants: grant EXECUTE only to the dedicated Medora application role
-- after it is provisioned. See infra/medora/studio/README.md.

CREATE TABLE medora.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  created_by text NOT NULL,
  assigned_to text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','confirmed','cancelled','completed','no_show')),
  -- Opaque reference only: no patient name, diagnosis or clinical note here.
  patient_ref uuid,
  external_calendar text CHECK (external_calendar IN ('google','outlook','giponext','alfadocs')),
  external_event_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  UNIQUE (organization_id, external_calendar, external_event_ref)
);

CREATE INDEX appointments_org_starts_idx
  ON medora.appointments(organization_id, starts_at);

CREATE TABLE medora.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  uploaded_by text NOT NULL,
  -- Private object-storage key only. Never a public URL or client-supplied path.
  object_key text NOT NULL UNIQUE,
  detected_media_type text NOT NULL,
  byte_size bigint NOT NULL CHECK (byte_size BETWEEN 1 AND 15728640),
  content_sha256 text NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  scan_status text NOT NULL DEFAULT 'pending'
    CHECK (scan_status IN ('pending','clean','rejected','error')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, id)
);

CREATE INDEX documents_org_created_idx
  ON medora.documents(organization_id, created_at DESC);

CREATE TABLE medora.qr_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL,
  created_by text NOT NULL,
  token_sha256 text NOT NULL UNIQUE CHECK (token_sha256 ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  pin_hash text,
  max_views integer NOT NULL DEFAULT 1 CHECK (max_views BETWEEN 1 AND 100),
  view_count integer NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (organization_id, document_id)
    REFERENCES medora.documents(organization_id, id) ON DELETE CASCADE
);

CREATE TABLE medora.audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  actor_subject text NOT NULL,
  action text NOT NULL CHECK (length(action) BETWEEN 1 AND 100),
  resource_type text NOT NULL CHECK (length(resource_type) BETWEEN 1 AND 80),
  resource_id uuid,
  -- Allowlisted, non-clinical metadata only. Never store document text or prompts.
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_events_org_created_idx
  ON medora.audit_events(organization_id, created_at DESC);

CREATE OR REPLACE FUNCTION medora.reject_audit_mutation()
RETURNS trigger LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $$
BEGIN
  RAISE EXCEPTION 'medora.audit_events is append-only';
END;
$$;

CREATE TRIGGER audit_events_no_update
  BEFORE UPDATE OR DELETE ON medora.audit_events
  FOR EACH ROW EXECUTE FUNCTION medora.reject_audit_mutation();

ALTER TABLE medora.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.organizations FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.appointments FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.documents FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.qr_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.qr_shares FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.audit_events FORCE ROW LEVEL SECURITY;

CREATE POLICY organizations_member_select ON medora.organizations
  FOR SELECT USING (medora.is_org_member(id));

CREATE POLICY memberships_member_select ON medora.memberships
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY memberships_admin_insert ON medora.memberships
  FOR INSERT
  WITH CHECK (
    medora.has_org_role(organization_id, ARRAY['owner'])
    OR (
      role <> 'owner'
      AND medora.has_org_role(organization_id, ARRAY['admin'])
    )
  );
CREATE POLICY memberships_admin_update ON medora.memberships
  FOR UPDATE
  USING (
    medora.has_org_role(organization_id, ARRAY['owner'])
    OR (
      role <> 'owner'
      AND medora.has_org_role(organization_id, ARRAY['admin'])
    )
  )
  WITH CHECK (
    medora.has_org_role(organization_id, ARRAY['owner'])
    OR (
      role <> 'owner'
      AND medora.has_org_role(organization_id, ARRAY['admin'])
    )
  );
CREATE POLICY memberships_owner_delete ON medora.memberships
  FOR DELETE USING (medora.has_org_role(organization_id, ARRAY['owner']));

CREATE POLICY appointments_member_all ON medora.appointments
  FOR ALL
  USING (medora.is_org_member(organization_id))
  WITH CHECK (medora.is_org_member(organization_id));

CREATE POLICY documents_member_all ON medora.documents
  FOR ALL
  USING (medora.is_org_member(organization_id))
  WITH CHECK (medora.is_org_member(organization_id));

CREATE POLICY qr_shares_member_all ON medora.qr_shares
  FOR ALL
  USING (medora.is_org_member(organization_id))
  WITH CHECK (medora.is_org_member(organization_id));

CREATE POLICY audit_events_member_select ON medora.audit_events
  FOR SELECT USING (medora.is_org_member(organization_id));
CREATE POLICY audit_events_member_insert ON medora.audit_events
  FOR INSERT
  WITH CHECK (
    medora.is_org_member(organization_id)
    AND actor_subject = nullif(current_setting('medora.user_subject', true), '')
  );

COMMIT;

-- REQUIRED BEFORE USE:
-- 1. Provision a non-owner application DB role with no BYPASSRLS privilege.
-- 2. Grant only required schema/table/sequence privileges to that role.
-- 3. Set verified user + organization context with SET LOCAL inside every
--    transaction; never reuse connection context across requests.
-- 4. Add server-side role/action authorization, last-owner protections,
--    upload scanning, encryption, key management, backups and restore tests.
-- 5. Add a separate, carefully reviewed public QR resolver; this schema does
--    not permit anonymous QR access.
-- 6. Run tenant-isolation, privilege-escalation and concurrency tests.
