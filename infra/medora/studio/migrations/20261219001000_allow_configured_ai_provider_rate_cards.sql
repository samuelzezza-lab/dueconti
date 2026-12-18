-- Allow settlement for explicitly priced private and Google Vertex EU providers.
-- The application still reserves the worst-case cost before provider dispatch.
BEGIN;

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
     OR p_provider IS NULL OR p_provider NOT IN ('mistral_eu','google_vertex_eu','private_openai_compatible')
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

REVOKE ALL ON FUNCTION medora.settle_organization_ai_budget(uuid, text, text, text, text, integer, integer, integer, bigint, text) FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.settle_organization_ai_budget(uuid, text, text, text, text, integer, integer, integer, bigint, text) TO service_role;

COMMIT;
