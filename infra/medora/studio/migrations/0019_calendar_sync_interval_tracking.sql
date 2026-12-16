BEGIN;

ALTER TABLE medora.calendar_event_links
  ADD COLUMN IF NOT EXISTS synced_starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS synced_ends_at timestamptz;

ALTER TABLE medora.calendar_event_links
  DROP CONSTRAINT IF EXISTS calendar_event_links_synced_interval_check;
ALTER TABLE medora.calendar_event_links
  ADD CONSTRAINT calendar_event_links_synced_interval_check
  CHECK (
    (synced_starts_at IS NULL AND synced_ends_at IS NULL)
    OR (synced_starts_at IS NOT NULL AND synced_ends_at > synced_starts_at)
  );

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
          WHERE link.connection_id = busy.connection_id
            AND link.appointment_id = OLD.id
            AND link.synced_starts_at = busy.starts_at
            AND link.synced_ends_at = busy.ends_at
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
