BEGIN;

CREATE TABLE IF NOT EXISTS medora.calendar_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  professional_subject text NOT NULL,
  connected_by text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('google','microsoft','giponext','alfadocs')),
  external_account_label text,
  external_calendar_id text,
  credential_ciphertext text NOT NULL,
  sync_cursor_ciphertext text,
  status text NOT NULL DEFAULT 'connected' CHECK (status IN ('connected','reauthorization_required','disconnected','error')),
  last_synced_at timestamptz,
  last_error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, professional_subject, provider, external_calendar_id)
);

CREATE INDEX IF NOT EXISTS calendar_connections_org_professional_idx
  ON medora.calendar_connections (organization_id, professional_subject, status);

CREATE TABLE IF NOT EXISTS medora.calendar_oauth_states (
  state_hash text PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  professional_subject text NOT NULL,
  initiated_by text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('google','microsoft')),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS calendar_oauth_states_expiry_idx
  ON medora.calendar_oauth_states (expires_at);

CREATE TABLE IF NOT EXISTS medora.calendar_busy_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES medora.calendar_connections(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  professional_subject text NOT NULL,
  external_event_hash text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  UNIQUE (connection_id, external_event_hash)
);

CREATE INDEX IF NOT EXISTS calendar_busy_slots_lookup_idx
  ON medora.calendar_busy_slots (organization_id, professional_subject, starts_at, ends_at);

ALTER TABLE medora.calendar_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.calendar_connections FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.calendar_oauth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.calendar_oauth_states FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.calendar_busy_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.calendar_busy_slots FORCE ROW LEVEL SECURITY;

REVOKE ALL ON medora.calendar_connections, medora.calendar_oauth_states, medora.calendar_busy_slots FROM PUBLIC, anon, authenticated;
GRANT ALL ON medora.calendar_connections, medora.calendar_oauth_states, medora.calendar_busy_slots TO service_role;


CREATE OR REPLACE FUNCTION medora.reject_appointment_during_external_busy_slot()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_professional_subject text := COALESCE(NEW.assigned_to::text, NEW.created_by::text);
BEGIN
  IF NEW.status <> 'cancelled' AND EXISTS (
    SELECT 1
    FROM medora.calendar_busy_slots AS busy
    WHERE busy.organization_id = NEW.organization_id
      AND busy.professional_subject = v_professional_subject
      AND busy.starts_at < NEW.ends_at
      AND busy.ends_at > NEW.starts_at
  ) THEN
    RAISE EXCEPTION 'Fascia oraria già occupata da un calendario esterno.'
      USING ERRCODE = '23P01';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION medora.reject_appointment_during_external_busy_slot() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS appointments_external_calendar_conflict ON medora.appointments;
CREATE TRIGGER appointments_external_calendar_conflict
BEFORE INSERT OR UPDATE OF organization_id, assigned_to, created_by, starts_at, ends_at, status
ON medora.appointments
FOR EACH ROW
EXECUTE FUNCTION medora.reject_appointment_during_external_busy_slot();

COMMIT;
