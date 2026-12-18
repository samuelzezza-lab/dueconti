-- Remember whether OAuth was initiated from the multi-sector CRM or the healthcare agenda.
BEGIN;
ALTER TABLE medora.calendar_oauth_states
  ADD COLUMN return_to_crm boolean NOT NULL DEFAULT false;
COMMIT;
