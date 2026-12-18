-- Verify pg_net cannot be used by browser-facing or application-scoped roles.
BEGIN;

DO $pg_net_privilege_checks$
DECLARE
  v_signature text;
  v_function regprocedure;
  v_role text;
BEGIN
  FOREACH v_signature IN ARRAY ARRAY[
    'net.http_get(text,jsonb,jsonb,integer)',
    'net.http_post(text,jsonb,jsonb,jsonb,integer)',
    'net.http_delete(text,jsonb,jsonb,integer,jsonb)',
    'net.http_collect_response(bigint,boolean)'
  ]
  LOOP
    v_function := to_regprocedure(v_signature);
    IF v_function IS NULL THEN
      RAISE EXCEPTION 'Expected pg_net function missing: %', v_signature;
    END IF;

    FOREACH v_role IN ARRAY ARRAY['anon','authenticated','medora_app','medora_qr_resolver']
    LOOP
      IF has_function_privilege(v_role, v_function, 'EXECUTE') THEN
        RAISE EXCEPTION 'Untrusted role % can execute %', v_role, v_signature;
      END IF;
    END LOOP;

    IF NOT has_function_privilege('service_role', v_function, 'EXECUTE') THEN
      RAISE EXCEPTION 'Trusted server role cannot execute %', v_signature;
    END IF;
  END LOOP;
END
$pg_net_privilege_checks$;

-- New functions created by the extension owner must not regain PUBLIC EXECUTE.
SET ROLE supabase_admin;
CREATE FUNCTION net.default_acl_probe() RETURNS integer
  LANGUAGE sql IMMUTABLE AS 'SELECT 1';
RESET ROLE;

DO $future_acl$
BEGIN
  IF has_function_privilege('anon', 'net.default_acl_probe()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Future pg_net functions inherit PUBLIC EXECUTE';
  END IF;
END
$future_acl$;

ROLLBACK;
