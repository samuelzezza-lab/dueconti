-- Add covering indexes for tenant-scoped foreign keys used by job/calendar records.
-- These indexes support joins and parent-row deletes/updates without changing access policy.
BEGIN;

CREATE INDEX IF NOT EXISTS professional_job_calendar_events_org_connection_idx
  ON medora.professional_job_calendar_events (organization_id, connection_id);

CREATE INDEX IF NOT EXISTS professional_jobs_org_contact_idx
  ON medora.professional_jobs (organization_id, contact_id);

COMMIT;
