-- Verify that service-only Sanità360 tables have explicit deny-all RLS policies.
BEGIN;

DO $deny_policy_checks$
DECLARE
  table_name text;
  policy_name text;
  policy_qual text;
  policy_check text;
  service_bypass boolean;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'calendar_busy_slots',
    'calendar_connections',
    'calendar_event_links',
    'calendar_oauth_states',
    'team_invitations',
    'request_rate_limits'
  ] LOOP
    policy_name := table_name || '_deny_client_access';
    SELECT qual, with_check INTO policy_qual, policy_check
    FROM pg_policies
    WHERE schemaname = 'medora'
      AND tablename = table_name
      AND policyname = policy_name;
    IF NOT FOUND OR policy_qual <> 'false' OR policy_check <> 'false' THEN
      RAISE EXCEPTION 'Missing explicit deny-all RLS policy on medora.%', table_name;
    END IF;
  END LOOP;

  SELECT rolbypassrls INTO service_bypass
  FROM pg_roles WHERE rolname = 'service_role';
  IF service_bypass IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role must retain BYPASSRLS for guarded server-only access';
  END IF;
END
$deny_policy_checks$;

ROLLBACK;
