-- Verify monthly organization AI caps, atomic reservations, settlement and private access.
BEGIN;

CREATE TEMP TABLE ai_budget_test_org ON COMMIT DROP AS
  WITH inserted AS (
    INSERT INTO medora.organizations(display_name)
    VALUES ('temporary-ai-budget-test')
    RETURNING id
  )
  SELECT id FROM inserted;

CREATE TEMP TABLE ai_budget_test_results (
  plan_pro_configured boolean,
  enterprise_missing_cap_rejected boolean,
  enterprise_custom_configured boolean,
  configured_plan_summary jsonb,
  first_reservation boolean,
  over_budget_reservation boolean,
  released_reservation boolean,
  settled_reservation boolean,
  post_settlement_over_budget boolean,
  suspended_plan_reservation boolean,
  budget_summary jsonb
) ON COMMIT DROP;
INSERT INTO ai_budget_test_results DEFAULT VALUES;
GRANT SELECT ON ai_budget_test_org TO service_role;
GRANT SELECT, INSERT, UPDATE ON ai_budget_test_results TO service_role;

SET LOCAL ROLE service_role;
UPDATE ai_budget_test_results
SET plan_pro_configured = (
  SELECT medora.configure_organization_ai_budget(id, 'professional', 'active', NULL)
  FROM ai_budget_test_org
);
UPDATE ai_budget_test_results
SET enterprise_missing_cap_rejected = (
  SELECT medora.configure_organization_ai_budget(id, 'enterprise', 'active', NULL)
  FROM ai_budget_test_org
);
UPDATE ai_budget_test_results
SET enterprise_custom_configured = (
  SELECT medora.configure_organization_ai_budget(id, 'enterprise', 'active', 50000000)
  FROM ai_budget_test_org
);
UPDATE ai_budget_test_results
SET configured_plan_summary = (
  SELECT medora.get_organization_ai_budget_summary(id)
  FROM ai_budget_test_org
);
RESET ROLE;

UPDATE medora.organization_ai_budgets
SET plan_code = 'pilot', billing_status = 'trial', monthly_budget_usd_micros = 1000000
WHERE organization_id = (SELECT id FROM ai_budget_test_org);

SET LOCAL ROLE service_role;
UPDATE ai_budget_test_results
SET first_reservation = (
  SELECT medora.reserve_organization_ai_budget(id, '10000000-0000-4000-8000-000000000001', 800000)
  FROM ai_budget_test_org
);
UPDATE ai_budget_test_results
SET over_budget_reservation = (
  SELECT medora.reserve_organization_ai_budget(id, '10000000-0000-4000-8000-000000000002', 400000)
  FROM ai_budget_test_org
);
SELECT medora.release_organization_ai_budget('10000000-0000-4000-8000-000000000001');
UPDATE ai_budget_test_results
SET released_reservation = (
  SELECT medora.reserve_organization_ai_budget(id, '10000000-0000-4000-8000-000000000003', 800000)
  FROM ai_budget_test_org
);
UPDATE ai_budget_test_results
SET settled_reservation = medora.settle_organization_ai_budget(
  '10000000-0000-4000-8000-000000000003',
  'budget-test-operator',
  'professional_assistant_chat',
  'private_openai_compatible',
  'Qwen/Qwen3-8B',
  1000, 100, 1100, 750000,
  'qwen3-self-hosted-test-rate-card'
);
UPDATE ai_budget_test_results
SET post_settlement_over_budget = (
  SELECT medora.reserve_organization_ai_budget(id, '10000000-0000-4000-8000-000000000004', 300000)
  FROM ai_budget_test_org
);
UPDATE ai_budget_test_results
SET budget_summary = (
  SELECT medora.get_organization_ai_budget_summary(id)
  FROM ai_budget_test_org
);
RESET ROLE;

UPDATE medora.organization_ai_budgets
SET billing_status = 'suspended'
WHERE organization_id = (SELECT id FROM ai_budget_test_org);

SET LOCAL ROLE service_role;
UPDATE ai_budget_test_results
SET suspended_plan_reservation = (
  SELECT medora.reserve_organization_ai_budget(id, '10000000-0000-4000-8000-000000000005', 1000)
  FROM ai_budget_test_org
);
RESET ROLE;

DO $verify$
DECLARE
  v_results ai_budget_test_results%ROWTYPE;
BEGIN
  SELECT * INTO v_results FROM ai_budget_test_results;
  IF v_results.plan_pro_configured IS DISTINCT FROM true
     OR v_results.enterprise_missing_cap_rejected IS DISTINCT FROM false
     OR v_results.enterprise_custom_configured IS DISTINCT FROM true
     OR v_results.configured_plan_summary->>'planCode' <> 'enterprise'
     OR (v_results.configured_plan_summary->>'monthlyBudgetUsdMicros')::bigint <> 50000000
     OR v_results.first_reservation IS DISTINCT FROM true
     OR v_results.over_budget_reservation IS DISTINCT FROM false
     OR v_results.released_reservation IS DISTINCT FROM true
     OR v_results.settled_reservation IS DISTINCT FROM true
     OR v_results.post_settlement_over_budget IS DISTINCT FROM false
     OR v_results.suspended_plan_reservation IS DISTINCT FROM false
     OR (v_results.budget_summary->>'usagePercent')::numeric <> 75.0
     OR v_results.budget_summary->'thresholdsReached' <> '[70]'::jsonb THEN
    RAISE EXCEPTION 'Monthly AI budget reservation/settlement behavior is incorrect: %', row_to_json(v_results);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.ai_usage_events u
    JOIN ai_budget_test_org o ON o.id = u.organization_id
    WHERE u.reservation_id = '10000000-0000-4000-8000-000000000003'
      AND u.estimated_cost_usd_micros = 750000
      AND u.input_tokens = 1000 AND u.output_tokens = 100
  ) THEN
    RAISE EXCEPTION 'Settled AI usage event was not written atomically';
  END IF;

  IF has_table_privilege('service_role','medora.organization_ai_budgets','SELECT')
     OR has_table_privilege('service_role','medora.ai_usage_reservations','SELECT')
     OR has_table_privilege('anon','medora.organization_ai_budgets','SELECT')
     OR has_table_privilege('authenticated','medora.ai_usage_reservations','SELECT')
     OR has_table_privilege('medora_app','medora.ai_usage_reservations','SELECT') THEN
    RAISE EXCEPTION 'Budget tables are directly accessible to a client role';
  END IF;

  IF NOT has_function_privilege('service_role','medora.reserve_organization_ai_budget(uuid,uuid,bigint)','EXECUTE')
     OR has_function_privilege('anon','medora.reserve_organization_ai_budget(uuid,uuid,bigint)','EXECUTE')
     OR has_function_privilege('anon','medora.get_organization_ai_budget_summary(uuid)','EXECUTE')
     OR has_function_privilege('authenticated','medora.settle_organization_ai_budget(uuid,text,text,text,text,integer,integer,integer,bigint,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Budget RPC grants are not server-only';
  END IF;

  IF (
    SELECT count(*) FROM medora.ai_budget_alerts a
    JOIN ai_budget_test_org o ON o.id = a.organization_id
    WHERE a.threshold_percent = 70
      AND a.spent_usd_micros = 750000
  ) <> 1 THEN
    RAISE EXCEPTION '70%% budget threshold alert was not generated exactly once';
  END IF;

  IF has_table_privilege('anon','medora.ai_budget_alerts','SELECT')
     OR has_table_privilege('authenticated','medora.ai_budget_alerts','SELECT')
     OR has_table_privilege('medora_app','medora.ai_budget_alerts','SELECT')
     OR has_table_privilege('service_role','medora.ai_budget_alerts','SELECT')
     OR has_function_privilege('anon','medora.get_organization_ai_budget_alerts(uuid,integer)','EXECUTE')
     OR NOT has_function_privilege('service_role','medora.get_organization_ai_budget_alerts(uuid,integer)','EXECUTE') THEN
    RAISE EXCEPTION 'AI budget alerts are not protected by server-only access';
  END IF;

  IF NOT (
    SELECT c.relrowsecurity AND c.relforcerowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='medora' AND c.relname='ai_budget_alerts'
  ) THEN
    RAISE EXCEPTION 'AI budget alerts RLS is not enabled and forced';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'medora.ai_usage_events'::regclass
      AND conname = 'ai_usage_events_reservation_id_fkey'
      AND confdeltype = 'c'
  ) THEN
    RAISE EXCEPTION 'Usage reservation cleanup does not cascade';
  END IF;

  IF NOT (
    SELECT c.relrowsecurity AND c.relforcerowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='medora' AND c.relname='organization_ai_budgets'
  ) OR NOT (
    SELECT c.relrowsecurity AND c.relforcerowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='medora' AND c.relname='ai_usage_reservations'
  ) THEN
    RAISE EXCEPTION 'Budget table RLS is not enabled and forced';
  END IF;
END
$verify$;

ROLLBACK;
