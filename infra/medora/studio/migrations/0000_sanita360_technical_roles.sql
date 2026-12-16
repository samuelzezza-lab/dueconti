-- Sanità360 technical roles. Apply before the Studio schema migrations.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='medora_app') THEN
    CREATE ROLE medora_app NOLOGIN NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='medora_qr_resolver') THEN
    CREATE ROLE medora_qr_resolver NOLOGIN BYPASSRLS;
  END IF;
END $$;

-- Supabase's migration session runs as postgres, which is not necessarily a
-- PostgreSQL superuser. Membership allows it to assign ownership to the
-- dedicated NOLOGIN resolver role during the following QR migration.
GRANT medora_qr_resolver TO postgres;
