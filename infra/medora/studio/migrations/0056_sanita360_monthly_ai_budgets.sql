-- Monthly AI cost caps with atomic pre-call reservations and post-call settlement.
-- Budgets are internal USD provider-cost guardrails, not customer-facing credits.
BEGIN;

CREATE TABLE medora.organization_ai_budgets (
  organization_id uuid PRIMARY KEY REFERENCES medora.organizations(id) ON DELETE CASCADE,
  plan_code text NOT NULL DEFAULT 'pilot'
    CHECK (plan_code IN ('pilot','essential','professional','studio','team','enterprise')),
  billing_status text NOT NULL DEFAULT 'trial'
    CHECK (billing_status IN ('trial','active','past_due','suspended','cancelled')),
  monthly_budget_usd_micros bigint NOT NULL DEFAULT 3000000
    CHECK (monthly_budget_usd_micros BETWEEN 100000 AND 100000000000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE medora.ai_usage_reservations (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES medora.organizations(id) ON DELETE CASCADE,
  reserved_cost_usd_micros bigint NOT NULL
    CHECK (reserved_cost_usd_micros BETWEEN 1 AND 1000000000),
  actual_cost_usd_micros bigint
    CHECK (actual_cost_usd_micros IS NULL OR actual_cost_usd_micros BETWEEN 0 AND 1000000000),
  status text NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved','settled','released')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz,
  CHECK (
    (status = 'settled' AND actual_cost_usd_micros IS NOT NULL AND settled_at IS NOT NULL)
    OR
    (status <> 'settled' AND actual_cost_usd_micros IS NULL AND settled_at IS NULL)
  )
);

CREATE INDEX ai_usage_reservations_org_created_idx
  ON medora.ai_usage_reservations(organization_id, created_at DESC);
CREATE INDEX ai_usage_reservations_active_idx
  ON medora.ai_usage_reservations(organization_id, expires_at)
  WHERE status = 'reserved';

ALTER TABLE medora.ai_usage_events
  ADD COLUMN reservation_id uuid UNIQUE
  REFERENCES medora.ai_usage_reservations(id) ON DELETE RESTRICT;

ALTER TABLE medora.organization_ai_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.organization_ai_budgets FORCE ROW LEVEL SECURITY;
ALTER TABLE medora.ai_usage_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.ai_usage_reservations FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_ai_budgets_deny_client_access
  ON medora.organization_ai_budgets FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);
CREATE POLICY ai_usage_reservations_deny_client_access
  ON medora.ai_usage_reservations FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

REVOKE ALL ON medora.organization_ai_budgets FROM PUBLIC, anon, authenticated, medora_app, service_role;
REVOKE ALL ON medora.ai_usage_reservations FROM PUBLIC, anon, authenticated, medora_app, service_role;

-- Existing organizations start on a small, internal pilot allowance.
INSERT INTO medora.organization_ai_budgets (organization_id, plan_code, billing_status, monthly_budget_usd_micros)
SELECT id, 'pilot', 'trial', 3000000
FROM medora.organizations
ON CONFLICT (organization_id) DO NOTHING;

CREATE OR REPLACE FUNCTION medora.create_default_organization_ai_budget()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
BEGIN
  INSERT INTO medora.organization_ai_budgets (
    organization_id, plan_code, billing_status, monthly_budget_usd_micros
  ) VALUES (NEW.id, 'pilot', 'trial', 3000000)
  ON CONFLICT (organization_id) DO NOTHING;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER organizations_create_default_ai_budget
AFTER INSERT ON medora.organizations
FOR EACH ROW EXECUTE FUNCTION medora.create_default_organization_ai_budget();

CREATE OR REPLACE FUNCTION medora.reserve_organization_ai_budget(
  p_organization_id uuid,
  p_reservation_id uuid,
  p_reserved_cost_usd_micros bigint
)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_budget bigint;
  v_status text;
  v_period_start timestamptz;
  v_spent bigint;
  v_reserved bigint;
BEGIN
  IF p_organization_id IS NULL OR p_reservation_id IS NULL
     OR p_reserved_cost_usd_micros NOT BETWEEN 1 AND 1000000000 THEN
    RETURN false;
  END IF;

  SELECT monthly_budget_usd_micros, billing_status
    INTO v_budget, v_status
  FROM medora.organization_ai_budgets
  WHERE organization_id = p_organization_id
  FOR UPDATE;

  IF NOT FOUND OR v_status NOT IN ('trial','active') THEN
    RETURN false;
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

  IF v_spent + v_reserved + p_reserved_cost_usd_micros > v_budget THEN
    RETURN false;
  END IF;

  INSERT INTO medora.ai_usage_reservations (
    id, organization_id, reserved_cost_usd_micros
  ) VALUES (
    p_reservation_id, p_organization_id, p_reserved_cost_usd_micros
  );

  RETURN true;
EXCEPTION WHEN unique_violation THEN
  RETURN false;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.settle_organization_ai_budget(
  p_reservation_id uuid,
  p_actor_subject text,
  p_task text,
  p_provider text,
  p_model text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_total_tokens integer,
  p_actual_cost_usd_micros bigint,
  p_pricing_version text
)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  v_reservation medora.ai_usage_reservations%ROWTYPE;
BEGIN
  IF p_reservation_id IS NULL
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255
     OR p_task IS NULL OR length(p_task) NOT BETWEEN 1 AND 80
     OR p_provider <> 'mistral_eu'
     OR p_model IS NULL OR length(p_model) NOT BETWEEN 1 AND 128
     OR p_input_tokens NOT BETWEEN 0 AND 10000000
     OR p_output_tokens NOT BETWEEN 0 AND 10000000
     OR p_total_tokens <> p_input_tokens + p_output_tokens
     OR p_actual_cost_usd_micros NOT BETWEEN 0 AND 1000000000
     OR p_pricing_version IS NULL OR length(p_pricing_version) NOT BETWEEN 1 AND 80 THEN
    RETURN false;
  END IF;

  SELECT * INTO v_reservation
  FROM medora.ai_usage_reservations
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND OR v_reservation.status <> 'reserved'
     OR v_reservation.expires_at <= statement_timestamp()
     OR p_actual_cost_usd_micros > v_reservation.reserved_cost_usd_micros THEN
    RETURN false;
  END IF;

  INSERT INTO medora.ai_usage_events (
    organization_id, actor_subject, task, provider, model,
    input_tokens, output_tokens, total_tokens,
    estimated_cost_usd_micros, pricing_version, reservation_id
  ) VALUES (
    v_reservation.organization_id, p_actor_subject, p_task, p_provider, p_model,
    p_input_tokens, p_output_tokens, p_total_tokens,
    p_actual_cost_usd_micros, p_pricing_version, p_reservation_id
  );

  UPDATE medora.ai_usage_reservations
  SET status = 'settled',
      actual_cost_usd_micros = p_actual_cost_usd_micros,
      settled_at = statement_timestamp()
  WHERE id = p_reservation_id;

  RETURN true;
EXCEPTION WHEN unique_violation OR check_violation THEN
  RETURN false;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.release_organization_ai_budget(
  p_reservation_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora
AS $function$
BEGIN
  UPDATE medora.ai_usage_reservations
  SET status = 'released'
  WHERE id = p_reservation_id
    AND status = 'reserved';
  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION medora.create_default_organization_ai_budget() FROM PUBLIC, anon, authenticated, medora_app;
REVOKE ALL ON FUNCTION medora.reserve_organization_ai_budget(uuid, uuid, bigint) FROM PUBLIC, anon, authenticated, medora_app;
REVOKE ALL ON FUNCTION medora.settle_organization_ai_budget(uuid, text, text, text, text, integer, integer, integer, bigint, text) FROM PUBLIC, anon, authenticated, medora_app;
REVOKE ALL ON FUNCTION medora.release_organization_ai_budget(uuid) FROM PUBLIC, anon, authenticated, medora_app;

GRANT EXECUTE ON FUNCTION medora.reserve_organization_ai_budget(uuid, uuid, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION medora.settle_organization_ai_budget(uuid, text, text, text, text, integer, integer, integer, bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION medora.release_organization_ai_budget(uuid) TO service_role;

COMMIT;
