BEGIN;

CREATE TABLE IF NOT EXISTS medora.calendar_event_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES medora.calendar_connections(id) ON DELETE CASCADE,
  appointment_id uuid NOT NULL,
  external_event_id text NOT NULL,
  external_etag text,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, appointment_id),
  UNIQUE (connection_id, external_event_id)
);

CREATE INDEX IF NOT EXISTS calendar_event_links_appointment_idx
  ON medora.calendar_event_links (organization_id, appointment_id);

ALTER TABLE medora.calendar_event_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.calendar_event_links FORCE ROW LEVEL SECURITY;
REVOKE ALL ON medora.calendar_event_links FROM PUBLIC, anon, authenticated;
GRANT ALL ON medora.calendar_event_links TO service_role;

-- Existing OAuth grants only allowed reading availability. A fresh consent is required
-- before Sanità360 can create, update or delete calendar events.
UPDATE medora.calendar_connections
SET status = 'reauthorization_required',
    last_error_code = 'calendar_write_permission_required',
    updated_at = now()
WHERE provider IN ('google', 'microsoft') AND status = 'connected';

CREATE OR REPLACE FUNCTION medora.reject_appointment_during_external_busy_slot()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_professional_subject text := COALESCE(NEW.assigned_to, NEW.created_by);
BEGIN
  IF NEW.status <> 'cancelled' AND EXISTS (
    SELECT 1
    FROM medora.calendar_busy_slots AS busy
    WHERE busy.organization_id = NEW.organization_id
      AND busy.professional_subject = v_professional_subject
      AND busy.starts_at < NEW.ends_at
      AND busy.ends_at > NEW.starts_at
      AND NOT (
        TG_OP = 'UPDATE'
        AND EXISTS (
          SELECT 1
          FROM medora.calendar_event_links AS link
          JOIN medora.appointments AS old_appointment
            ON old_appointment.id = link.appointment_id
           AND old_appointment.organization_id = link.organization_id
          WHERE link.connection_id = busy.connection_id
            AND link.appointment_id = OLD.id
            AND old_appointment.starts_at = busy.starts_at
            AND old_appointment.ends_at = busy.ends_at
        )
      )
  ) THEN
    RAISE EXCEPTION 'Fascia oraria già occupata da un calendario esterno.'
      USING ERRCODE = '23P01';
  END IF;
  RETURN NEW;
END;
$function$;

COMMIT;
