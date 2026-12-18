-- Store token usage and conservative provider-cost estimates without retaining prompts or outputs.
BEGIN;

CREATE TABLE medora.ai_usage_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  actor_subject text NOT NULL CHECK (length(actor_subject) BETWEEN 1 AND 255),
  task text NOT NULL CHECK (length(task) BETWEEN 1 AND 80),
  provider text NOT NULL CHECK (provider IN ('mistral_eu','google_vertex_eu','private_openai_compatible')),
  model text NOT NULL CHECK (length(model) BETWEEN 1 AND 128),
  input_tokens integer NOT NULL CHECK (input_tokens BETWEEN 0 AND 10000000),
  output_tokens integer NOT NULL CHECK (output_tokens BETWEEN 0 AND 10000000),
  total_tokens integer NOT NULL CHECK (total_tokens BETWEEN 0 AND 20000000),
  estimated_cost_usd_micros bigint,
  pricing_version text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total_tokens = input_tokens + output_tokens),
  CHECK (
    (estimated_cost_usd_micros IS NULL AND pricing_version IS NULL)
    OR
    (estimated_cost_usd_micros IS NOT NULL AND estimated_cost_usd_micros >= 0
      AND pricing_version IS NOT NULL AND length(pricing_version) BETWEEN 1 AND 80)
  )
);

CREATE INDEX ai_usage_events_org_created_idx
  ON medora.ai_usage_events(organization_id, created_at DESC);
CREATE INDEX ai_usage_events_org_task_created_idx
  ON medora.ai_usage_events(organization_id, task, created_at DESC);

ALTER TABLE medora.ai_usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.ai_usage_events FORCE ROW LEVEL SECURITY;

CREATE POLICY ai_usage_events_deny_client_access
  ON medora.ai_usage_events FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

REVOKE ALL ON medora.ai_usage_events FROM PUBLIC, anon, authenticated, medora_app;
REVOKE ALL ON SEQUENCE medora.ai_usage_events_id_seq FROM PUBLIC, anon, authenticated, medora_app;
GRANT USAGE ON SCHEMA medora TO service_role;
GRANT SELECT, INSERT ON medora.ai_usage_events TO service_role;
GRANT USAGE ON SEQUENCE medora.ai_usage_events_id_seq TO service_role;

COMMIT;
