-- Ensure the one-time patient QR claim is bound to the exact current
-- organization notice hash, rather than a global/static notice identifier.
DO $patient_qr_notice_binding$
DECLARE
  claim_definition text;
BEGIN
  IF NOT (
    SELECT relrowsecurity AND relforcerowsecurity
    FROM pg_class
    WHERE oid = 'medora.organization_patient_notices'::regclass
  ) THEN
    RAISE EXCEPTION 'Organization patient notices must enforce RLS';
  END IF;

  IF NOT has_table_privilege('service_role', 'medora.organization_patient_notices', 'SELECT')
     OR NOT has_table_privilege('medora_qr_resolver', 'medora.organization_patient_notices', 'SELECT') THEN
    RAISE EXCEPTION 'Trusted server and QR resolver must read organization notice versions';
  END IF;

  IF has_table_privilege('anon', 'medora.organization_patient_notices', 'SELECT')
     OR has_table_privilege('authenticated', 'medora.organization_patient_notices', 'SELECT') THEN
    RAISE EXCEPTION 'Direct public notice-table access must remain unavailable';
  END IF;

  SELECT pg_get_functiondef(
    'medora.claim_patient_qr(text,text,boolean,boolean,text)'::regprocedure
  ) INTO claim_definition;

  IF position('notice.version = p_privacy_notice_version' IN claim_definition) = 0 THEN
    RAISE EXCEPTION 'QR claim must compare the acknowledgement with the current organization notice hash';
  END IF;
  IF position('p_privacy_notice_version' IN claim_definition) = 0
     OR position('^[a-f0-9]{64}$' IN claim_definition) = 0 THEN
    RAISE EXCEPTION 'QR claim must validate the exact SHA-256 notice version';
  END IF;
  IF position('sanita360-patient-notice-v1' IN claim_definition) > 0 THEN
    RAISE EXCEPTION 'QR claim must not rely on a global static notice version';
  END IF;

  IF NOT has_function_privilege(
    'service_role',
    'medora.claim_patient_qr(text,text,boolean,boolean,text)',
    'EXECUTE'
  ) OR has_function_privilege(
    'anon',
    'medora.claim_patient_qr(text,text,boolean,boolean,text)',
    'EXECUTE'
  ) OR has_function_privilege(
    'authenticated',
    'medora.claim_patient_qr(text,text,boolean,boolean,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Patient QR claim must remain callable only by trusted server roles';
  END IF;
END
$patient_qr_notice_binding$;
