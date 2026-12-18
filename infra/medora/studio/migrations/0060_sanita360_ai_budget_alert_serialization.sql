-- Serialize alert threshold evaluation across concurrent AI settlements.
-- The reservation RPC locks the same organization budget row before dispatch;
-- settlements lock it here so aggregate spend and threshold inserts are ordered.
BEGIN;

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
  WHERE organization_id = NEW.organization_id
  FOR UPDATE;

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

COMMIT;
