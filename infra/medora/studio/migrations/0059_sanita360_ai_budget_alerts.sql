-- Durable, deduplicated monthly AI budget alerts at 70%, 90% and 100%.
-- Alerts are generated transactionally when actual provider usage is settled.
BEGIN;

CREATE TABLE medora.ai_budget_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  period_start timestamptz NOT NULL,
  threshold_percent integer NOT NULL CHECK (threshold_percent IN (70, 90, 100)),
  budget_usd_micros bigint NOT NULL CHECK (budget_usd_micros > 0),
  spent_usd_micros bigint NOT NULL CHECK (spent_usd_micros >= 0),
  usage_percent numeric(7,2) NOT NULL CHECK (usage_percent >= 0),
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE (organization_id, period_start, threshold_percent)
);

CREATE INDEX ai_budget_alerts_org_created_idx
  ON medora.ai_budget_alerts (organization_id, created_at DESC);

ALTER TABLE medora.ai_budget_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.ai_budget_alerts FORCE ROW LEVEL SECURITY;
CREATE POLICY ai_budget_alerts_deny_client_access
  ON medora.ai_budget_alerts FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);
REVOKE ALL ON medora.ai_budget_alerts FROM PUBLIC, anon, authenticated, medora_app, service_role;

CREATE OR REPLACE FUNCTION medora.record_ai_budget_threshold_alerts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_budget bigint;
  v_period_start timestamptz;
  v_spent bigint;
  v_percent numeric(7,2);
BEGIN
  v_period_start := date_trunc('month', NEW.created_at AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';

  SELECT monthly_budget_usd_micros
  INTO v_budget
  FROM medora.organization_ai_budgets
  WHERE organization_id = NEW.organization_id;

  IF NOT FOUND OR v_budget <= 0 THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(sum(estimated_cost_usd_micros), 0)
  INTO v_spent
  FROM medora.ai_usage_events
  WHERE organization_id = NEW.organization_id
    AND created_at >= v_period_start
    AND created_at < v_period_start + interval '1 month';

  v_percent := round((v_spent::numeric / v_budget::numeric) * 100, 2);

  INSERT INTO medora.ai_budget_alerts (
    organization_id, period_start, threshold_percent,
    budget_usd_micros, spent_usd_micros, usage_percent
  )
  SELECT NEW.organization_id, v_period_start, threshold,
         v_budget, v_spent, v_percent
  FROM unnest(ARRAY[70, 90, 100]) AS levels(threshold)
  WHERE v_percent >= threshold
  ON CONFLICT (organization_id, period_start, threshold_percent) DO NOTHING;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION medora.record_ai_budget_threshold_alerts() FROM PUBLIC, anon, authenticated, medora_app, service_role;

CREATE TRIGGER ai_usage_events_create_budget_alerts
AFTER INSERT ON medora.ai_usage_events
FOR EACH ROW EXECUTE FUNCTION medora.record_ai_budget_threshold_alerts();

CREATE OR REPLACE FUNCTION medora.get_organization_ai_budget_alerts(
  p_organization_id uuid,
  p_limit integer DEFAULT 20
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_alerts jsonb;
BEGIN
  IF p_organization_id IS NULL OR p_limit NOT BETWEEN 1 AND 50 THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'thresholdPercent', threshold_percent,
        'budgetUsdMicros', budget_usd_micros,
        'spentUsdMicros', spent_usd_micros,
        'usagePercent', usage_percent,
        'periodStart', period_start,
        'createdAt', created_at
      ) ORDER BY created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_alerts
  FROM (
    SELECT id, threshold_percent, budget_usd_micros, spent_usd_micros,
           usage_percent, period_start, created_at
    FROM medora.ai_budget_alerts
    WHERE organization_id = p_organization_id
    ORDER BY created_at DESC
    LIMIT p_limit
  ) recent;

  RETURN v_alerts;
END;
$function$;

REVOKE ALL ON FUNCTION medora.get_organization_ai_budget_alerts(uuid, integer) FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.get_organization_ai_budget_alerts(uuid, integer) TO service_role;

COMMIT;
