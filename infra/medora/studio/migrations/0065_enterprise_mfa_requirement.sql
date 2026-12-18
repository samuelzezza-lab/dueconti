-- Require MFA before an organization can activate department-level isolation.
-- Existing organization-wide tenants remain unchanged.
BEGIN;

ALTER TABLE medora.organizations
  ADD COLUMN IF NOT EXISTS mfa_required boolean NOT NULL DEFAULT false;

UPDATE medora.organizations
SET mfa_required = true
WHERE access_scope = 'department' AND mfa_required = false;

DO $constraint$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_department_scope_requires_mfa'
      AND conrelid = 'medora.organizations'::regclass
  ) THEN
    ALTER TABLE medora.organizations
      ADD CONSTRAINT organizations_department_scope_requires_mfa
      CHECK (access_scope <> 'department' OR mfa_required = true);
  END IF;
END
$constraint$;

COMMENT ON COLUMN medora.organizations.mfa_required IS
  'When true, authenticated professional API requests require a verified aal2 Supabase session. Department-scoped organizations must keep this enabled.';

COMMIT;
