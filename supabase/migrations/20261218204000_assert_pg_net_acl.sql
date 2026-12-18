-- The current Supabase SQL connection is not the owner of pg_net's functions.
-- Keep this migration non-blocking so unrelated, safe migrations can proceed.
-- The explicit owner-level ACL assertion is deferred to 20261218206000_assert_pg_net_acl.sql.
DO $pg_net_owner_notice$
BEGIN
  IF to_regnamespace('net') IS NOT NULL THEN
    RAISE NOTICE 'pg_net ACL still requires owner-level verification; see 20261218206000_assert_pg_net_acl.sql.';
  END IF;
END
$pg_net_owner_notice$;
