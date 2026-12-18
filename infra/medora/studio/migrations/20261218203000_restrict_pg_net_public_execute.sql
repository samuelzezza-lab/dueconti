-- Restrict pg_net's outbound HTTP primitives to trusted server-side roles.
-- pg_net 0.20.0 is non-relocatable in the deployed projects; do not DROP or move it.
-- PUBLIC EXECUTE is the actual exposure: removing it prevents browser/API roles
-- from queuing arbitrary outbound requests while preserving server-side webhooks.
DO $pg_net_acl$
DECLARE
  v_role text;
  v_signature text;
  v_function regprocedure;
  v_trusted_role text;
BEGIN
  IF to_regnamespace('net') IS NULL THEN
    RAISE NOTICE 'pg_net schema not installed; skipping HTTP privilege hardening.';
    RETURN;
  END IF;

  REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA net FROM PUBLIC;

  FOR v_role IN
    SELECT rolname
    FROM pg_roles
    WHERE rolname IN ('anon', 'authenticated', 'medora_app', 'medora_qr_resolver')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA net FROM %I', v_role);
  END LOOP;

  FOREACH v_signature IN ARRAY ARRAY[
    'net.http_get(text,jsonb,jsonb,integer)',
    'net.http_post(text,jsonb,jsonb,jsonb,integer)',
    'net.http_delete(text,jsonb,jsonb,integer,jsonb)',
    'net.http_collect_response(bigint,boolean)'
  ]
  LOOP
    v_function := to_regprocedure(v_signature);
    IF v_function IS NOT NULL THEN
      FOREACH v_trusted_role IN ARRAY ARRAY['service_role', 'supabase_functions_admin']
      LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_trusted_role) THEN
          EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO %I', v_function, v_trusted_role);
        END IF;
      END LOOP;
    END IF;
  END LOOP;

  -- Keep future functions created by the pg_net extension owner private by default.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_admin') THEN
    ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA net
      REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
  END IF;
END
$pg_net_acl$;
