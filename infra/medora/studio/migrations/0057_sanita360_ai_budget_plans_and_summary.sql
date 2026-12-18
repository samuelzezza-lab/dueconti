-- Plan-specific AI caps and a tenant-authorized, server-read usage summary.
BEGIN;

CREATE OR REPLACE FUNCTION medora.configure_organization_ai_budget(
  p_organization_id uuid,
  p_plan_code text,
  p_billing_status text,
  p_custom_monthly_budget_usd_micros bigint DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_budget bigint;
BEGIN
  IF p_organization_id IS NULL
     OR p_plan_code NOT IN ('pilot','essential','professional','studio','team','enterprise')
     OR p_billing_status NOT IN ('trial','active','past_due','suspended','cancelled') THEN
    RETURN false;
  END IF;

  v_budget := CASE p_plan_code
    WHEN 'pilot' THEN 3000000
    WHEN 'essential' THEN 3000000
    WHEN 'professional' THEN 8000000
    WHEN 'studio' THEN 25000000
    WHEN 'team' THEN 60000000
    WHEN 'enterprise' THEN p_custom_monthly_budget_usd_micros
    ELSE NULL
  END;

  IF v_budget IS NULL OR v_budget NOT BETWEEN 100000 AND 100000000000 THEN
    RETURN false;
  END IF;

  UPDATE medora.organization_ai_budgets
  SET plan_code = p_plan_code,
      billing_status = p_billing_status,
      monthly_budget_usd_micros = v_budget,
      updated_at = statement_timestamp()
  WHERE organization_id = p_organization_id;

  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.get_organization_ai_budget_summary(
  p_organization_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_plan text;
  v_status text;
  v_budget bigint;
  v_period_start timestamptz;
  v_spent bigint;
  v_reserved bigint;
  v_remaining bigint;
  v_percent numeric;
  v_thresholds integer[];
BEGIN
  IF p_organization_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT plan_code, billing_status, monthly_budget_usd_micros
  INTO v_plan, v_status, v_budget
  FROM medora.organization_ai_budgets
  WHERE organization_id = p_organization_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_period_start := date_trunc('month', statement_timestamp() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';

  SELECT COALESCE(sum(estimated_cost_usd_micros), 0)
  INTO v_spent
  FROM medora.ai_usage_events
  WHERE organization_id = p_organization_id
    AND created_at >= v_period_start;

  SELECT COALESCE(sum(reserved_cost_usd_micros), 0)
  INTO v_reserved
  FROM medora.ai_usage_reservations
  WHERE organization_id = p_organization_id
    AND status = 'reserved'
    AND expires_at > statement_timestamp()
    AND created_at >= v_period_start;

  v_remaining := GREATEST(0, v_budget - v_spent - v_reserved);
  v_percent := CASE WHEN v_budget > 0
    THEN round(((v_spent + v_reserved)::numeric / v_budget::numeric) * 100, 1)
    ELSE 100 END;
  SELECT COALESCE(array_agg(threshold ORDER BY threshold), ARRAY[]::integer[])
  INTO v_thresholds
  FROM unnest(ARRAY[70,90,100]) AS thresholds(threshold)
  WHERE v_percent >= threshold;

  RETURN jsonb_build_object(
    'planCode', v_plan,
    'billingStatus', v_status,
    'currency', 'USD',
    'monthlyBudgetUsdMicros', v_budget,
    'spentUsdMicros', v_spent,
    'reservedUsdMicros', v_reserved,
    'remainingUsdMicros', v_remaining,
    'usagePercent', v_percent,
    'thresholdsReached', v_thresholds,
    'periodStart', v_period_start,
    'periodEnd', v_period_start + interval '1 month'
  );
END;
$function$;

REVOKE ALL ON FUNCTION medora.configure_organization_ai_budget(uuid,text,text,bigint) FROM PUBLIC, anon, authenticated, medora_app;
REVOKE ALL ON FUNCTION medora.get_organization_ai_budget_summary(uuid) FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.configure_organization_ai_budget(uuid,text,text,bigint) TO service_role;
GRANT EXECUTE ON FUNCTION medora.get_organization_ai_budget_summary(uuid) TO service_role;

COMMIT;
