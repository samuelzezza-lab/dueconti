-- Release gate: never silently accept a pg_net ACL migration that could not
-- revoke PUBLIC execution because the connection role does not own the extension.
DO $pg_net_acl_assert$
DECLARE
  v_signature text;
  v_function regprocedure;
  v_role text;
BEGIN
  IF to_regnamespace('net') IS NULL THEN
    RAISE NOTICE 'pg_net schema not installed; no outbound HTTP functions to audit.';
    RETURN;
  END IF;

  FOREACH v_signature IN ARRAY ARRAY[
    'net.http_get(text,jsonb,jsonb,integer)',
    'net.http_post(text,jsonb,jsonb,jsonb,integer)',
    'net.http_delete(text,jsonb,jsonb,integer,jsonb)',
    'net.http_collect_response(bigint,boolean)'
  ]
  LOOP
    v_function := to_regprocedure(v_signature);
    IF v_function IS NULL THEN
      CONTINUE;
    END IF;

    FOREACH v_role IN ARRAY ARRAY['anon','authenticated','medora_app','medora_qr_resolver']
    LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_role)
         AND has_function_privilege(v_role, v_function, 'EXECUTE') THEN
        RAISE EXCEPTION 'pg_net ACL release gate failed: role % can execute %; apply the ACL as the extension owner', v_role, v_signature;
      END IF;
    END LOOP;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role')
       AND NOT has_function_privilege('service_role', v_function, 'EXECUTE') THEN
      RAISE EXCEPTION 'pg_net ACL release gate failed: trusted service_role cannot execute %', v_signature;
    END IF;
  END LOOP;
END
$pg_net_acl_assert$;
