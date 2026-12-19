-- Patient QR has been retired from Sanità360. Remove its dedicated
-- BYPASSRLS role and the SECURITY DEFINER resolver functions it owns.
-- The clinician-approved PDF workflow remains the only patient handoff.
DO $retired_qr_role$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'medora_qr_resolver') THEN
    DROP OWNED BY medora_qr_resolver;
    DROP ROLE medora_qr_resolver;
  END IF;
END
$retired_qr_role$;
