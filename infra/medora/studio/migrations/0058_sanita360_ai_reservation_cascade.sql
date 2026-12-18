-- Keep tenant deletion semantics consistent for the usage ledger and its reservations.
BEGIN;

ALTER TABLE medora.ai_usage_events
  DROP CONSTRAINT ai_usage_events_reservation_id_fkey;

ALTER TABLE medora.ai_usage_events
  ADD CONSTRAINT ai_usage_events_reservation_id_fkey
  FOREIGN KEY (reservation_id)
  REFERENCES medora.ai_usage_reservations(id)
  ON DELETE CASCADE;

COMMIT;
