-- Scheduling fields and external calendar event links for non-health CRM jobs.
BEGIN;

ALTER TABLE medora.professional_jobs
  ADD COLUMN scheduled_starts_at timestamptz,
  ADD COLUMN scheduled_ends_at timestamptz,
  ADD CONSTRAINT professional_jobs_schedule_pair_check
    CHECK (
      (scheduled_starts_at IS NULL AND scheduled_ends_at IS NULL)
      OR
      (scheduled_starts_at IS NOT NULL AND scheduled_ends_at IS NOT NULL
       AND scheduled_ends_at > scheduled_starts_at
       AND scheduled_ends_at - scheduled_starts_at <= interval '24 hours')
    );

CREATE INDEX professional_jobs_scheduled_idx
  ON medora.professional_jobs(organization_id, sector, scheduled_starts_at)
  WHERE scheduled_starts_at IS NOT NULL;

CREATE TABLE medora.professional_job_calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  job_id uuid NOT NULL REFERENCES medora.professional_jobs(id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES medora.calendar_connections(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('google','microsoft')),
  external_event_id text NOT NULL CHECK (length(external_event_id) BETWEEN 1 AND 512),
  sync_status text NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('synced','error')),
  last_synced_at timestamptz,
  last_error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT professional_job_calendar_events_unique_connection
    UNIQUE (organization_id, job_id, connection_id),
  CONSTRAINT professional_job_calendar_events_external_unique
    UNIQUE (connection_id, external_event_id)
);

CREATE INDEX professional_job_calendar_events_job_idx
  ON medora.professional_job_calendar_events(organization_id, job_id);

ALTER TABLE medora.professional_job_calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.professional_job_calendar_events FORCE ROW LEVEL SECURITY;

CREATE POLICY professional_job_calendar_events_member_read
  ON medora.professional_job_calendar_events
  FOR SELECT USING (medora.is_org_member(organization_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON medora.professional_job_calendar_events TO service_role;
GRANT SELECT ON medora.professional_job_calendar_events TO medora_app;

COMMENT ON TABLE medora.professional_job_calendar_events IS
  'Links non-health CRM jobs to events written to an individually authorized Google or Microsoft calendar.';

COMMIT;
