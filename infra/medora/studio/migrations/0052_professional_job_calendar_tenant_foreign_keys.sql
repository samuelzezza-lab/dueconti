-- Enforce that a job, its organization and its calendar connection always share one tenant.
BEGIN;
ALTER TABLE medora.professional_jobs
  ADD CONSTRAINT professional_jobs_organization_id_unique UNIQUE (organization_id, id);
ALTER TABLE medora.calendar_connections
  ADD CONSTRAINT calendar_connections_organization_id_unique UNIQUE (organization_id, id);

ALTER TABLE medora.professional_job_calendar_events
  DROP CONSTRAINT professional_job_calendar_events_job_id_fkey,
  DROP CONSTRAINT professional_job_calendar_events_connection_id_fkey,
  ADD CONSTRAINT professional_job_calendar_events_job_tenant_fk
    FOREIGN KEY (organization_id, job_id)
    REFERENCES medora.professional_jobs(organization_id, id) ON DELETE CASCADE,
  ADD CONSTRAINT professional_job_calendar_events_connection_tenant_fk
    FOREIGN KEY (organization_id, connection_id)
    REFERENCES medora.calendar_connections(organization_id, id) ON DELETE CASCADE;
COMMIT;
