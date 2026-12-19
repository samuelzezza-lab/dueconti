-- Sanità360 has no dependency on pg_net or the retired patient QR resolver.
BEGIN;

DO $retired_integration_checks$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    RAISE EXCEPTION 'pg_net must not be installed in the Sanità360 database';
  END IF;

  IF to_regnamespace('net') IS NOT NULL THEN
    RAISE EXCEPTION 'The pg_net schema must not exist in the Sanità360 database';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'medora_qr_resolver') THEN
    RAISE EXCEPTION 'The retired BYPASSRLS QR resolver role must not exist';
  END IF;

  IF to_regprocedure('medora.claim_patient_qr(text,text,boolean,boolean,text)') IS NOT NULL
     OR to_regprocedure('medora.read_patient_qr_message(text)') IS NOT NULL
     OR to_regclass('medora.qr_shares') IS NOT NULL THEN
    RAISE EXCEPTION 'Retired patient QR storage and resolver functions must not exist';
  END IF;
END
$retired_integration_checks$;

ROLLBACK;
