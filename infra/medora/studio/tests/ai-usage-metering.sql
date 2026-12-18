-- Verify the private AI token usage ledger, server-only grants and numeric integrity.
BEGIN;

CREATE TEMP TABLE ai_usage_test_org ON COMMIT DROP AS
  WITH inserted AS (
    INSERT INTO medora.organizations(display_name)
    VALUES ('temporary-ai-metering-test')
    RETURNING id
  )
  SELECT id FROM inserted;
GRANT SELECT ON ai_usage_test_org TO service_role;

SET LOCAL ROLE service_role;
INSERT INTO medora.ai_usage_events(
  organization_id, actor_subject, task, provider, model,
  input_tokens, output_tokens, total_tokens,
  estimated_cost_usd_micros, pricing_version
)
SELECT id, 'test-service-role', 'professional_assistant_chat', 'mistral_eu',
  'mistral-small-2603', 1000, 100, 1100, 231, 'test-rate-card'
FROM ai_usage_test_org;
RESET ROLE;

DO $verify_ai_usage$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM medora.ai_usage_events u
    JOIN ai_usage_test_org o ON o.id = u.organization_id
    WHERE u.actor_subject = 'test-service-role'
      AND u.input_tokens = 1000 AND u.output_tokens = 100
      AND u.total_tokens = 1100 AND u.estimated_cost_usd_micros = 231
  ) THEN
    RAISE EXCEPTION 'Usage ledger insert/readback verification failed';
  END IF;

  IF NOT has_table_privilege('service_role','medora.ai_usage_events','INSERT')
     OR NOT has_table_privilege('service_role','medora.ai_usage_events','SELECT')
     OR has_table_privilege('anon','medora.ai_usage_events','SELECT')
     OR has_table_privilege('authenticated','medora.ai_usage_events','SELECT')
     OR has_table_privilege('medora_app','medora.ai_usage_events','SELECT') THEN
    RAISE EXCEPTION 'Usage ledger grants are not server-only';
  END IF;

  IF NOT (
    SELECT c.relrowsecurity AND c.relforcerowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='medora' AND c.relname='ai_usage_events'
  ) THEN
    RAISE EXCEPTION 'Usage ledger RLS is not enabled and forced';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='medora'
      AND tablename='ai_usage_events'
      AND policyname='ai_usage_events_deny_client_access'
      AND qual='false' AND with_check='false'
  ) THEN
    RAISE EXCEPTION 'Usage ledger deny-all policy is missing';
  END IF;
END
$verify_ai_usage$;

DO $invalid_usage$
DECLARE
  test_org uuid;
BEGIN
  SELECT id INTO test_org FROM ai_usage_test_org;
  BEGIN
    INSERT INTO medora.ai_usage_events(
      organization_id, actor_subject, task, provider, model,
      input_tokens, output_tokens, total_tokens
    ) VALUES (
      test_org, 'test', 'professional_assistant_chat', 'mistral_eu',
      'mistral-small-2603', 10, 5, 99
    );
    RAISE EXCEPTION 'Inconsistent token totals were accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO medora.ai_usage_events(
      organization_id, actor_subject, task, provider, model,
      input_tokens, output_tokens, total_tokens,
      estimated_cost_usd_micros
    ) VALUES (
      test_org, 'test', 'professional_assistant_chat', 'mistral_eu',
      'mistral-small-2603', 10, 5, 15, 1
    );
    RAISE EXCEPTION 'An estimated cost without a pricing version was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END
$invalid_usage$;

ROLLBACK;
