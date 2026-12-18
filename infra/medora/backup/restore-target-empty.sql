-- Refuse database restore unless user-owned schemas and Auth identities are empty.
DO $restore_target_guard$
DECLARE
  target_table record;
  has_rows boolean;
BEGIN
  IF to_regclass('auth.users') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM auth.users LIMIT 1)' INTO has_rows;
    IF has_rows THEN
      RAISE EXCEPTION 'Restore target is not empty: auth.users contains identities';
    END IF;
  END IF;

  FOR target_table IN
    SELECT namespace.nspname AS schema_name, relation.relname AS table_name
    FROM pg_class AS relation
    JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
    WHERE relation.relkind IN ('r','p','m')
      AND namespace.nspname NOT IN (
        'pg_catalog','information_schema','auth','storage','extensions',
        'graphql','graphql_public','net','realtime','supabase_functions',
        'supabase_migrations','vault','cron','_analytics','_realtime'
      )
      AND namespace.nspname NOT LIKE 'pg_%'
      -- These are derived budget metadata; the parent organization is the
      -- authoritative non-empty signal and is checked separately.
      AND NOT (
        namespace.nspname = 'medora'
        AND relation.relname IN ('organization_ai_budgets','ai_usage_reservations')
      )
      AND NOT EXISTS (
        SELECT 1
        FROM pg_depend AS dependency
        WHERE dependency.classid = 'pg_class'::regclass
          AND dependency.objid = relation.oid
          AND dependency.deptype = 'e'
      )
    ORDER BY namespace.nspname, relation.relname
  LOOP
    EXECUTE format(
      'SELECT EXISTS (SELECT 1 FROM %I.%I LIMIT 1)',
      target_table.schema_name,
      target_table.table_name
    ) INTO has_rows;
    IF has_rows THEN
      RAISE EXCEPTION 'Restore target contains rows in %.%',
        target_table.schema_name, target_table.table_name;
    END IF;
  END LOOP;
END
$restore_target_guard$;
