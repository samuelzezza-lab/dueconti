-- Release gate: pg_net's net schema must never be exposed through PostgREST.
-- The deployed pg_net extension is non-relocatable and owned by supabase_admin;
-- the normal postgres migration role cannot change its function ACLs. The
-- authoritative control we can verify is that PostgREST does not expose "net".
DO $pg_net_api_isolation$
DECLARE
  v_exposed_schemas text;
BEGIN
  SELECT regexp_replace(setting, '^pgrst\.db_schemas=', '')
    INTO v_exposed_schemas
  FROM pg_db_role_setting AS settings
  JOIN pg_roles AS role ON role.oid = settings.setrole
  CROSS JOIN LATERAL unnest(settings.setconfig) AS config(setting)
  WHERE role.rolname = 'authenticator'
    AND config.setting LIKE 'pgrst.db_schemas=%'
  ORDER BY settings.setdatabase DESC
  LIMIT 1;

  IF v_exposed_schemas IS NULL THEN
    RAISE EXCEPTION 'Cannot verify PostgREST exposed schemas for authenticator';
  END IF;

  IF 'net' = ANY(string_to_array(replace(v_exposed_schemas, ' ', ''), ',')) THEN
    RAISE EXCEPTION 'pg_net schema is exposed through PostgREST; remove net from pgrst.db_schemas';
  END IF;
END
$pg_net_api_isolation$;
