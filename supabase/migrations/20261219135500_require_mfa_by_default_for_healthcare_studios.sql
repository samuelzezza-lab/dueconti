-- Healthcare studios must use an MFA-assured Supabase session for protected operations.
ALTER TABLE medora.organizations ALTER COLUMN mfa_required SET DEFAULT true;
COMMENT ON COLUMN medora.organizations.mfa_required IS
  'New healthcare studios require AAL2 MFA for protected operations by default.';