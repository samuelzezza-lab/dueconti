-- Verify that only old, short-lived OAuth state is purged by the cleanup job.
-- Clinical documents, patient message versions and audit events are not touched.
BEGIN;

INSERT INTO medora.organizations(id, display_name)
VALUES ('d1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1', 'Studio retention test');

INSERT INTO medora.calendar_oauth_states(
  state_hash, organization_id, professional_subject, initiated_by,
  provider, expires_at, created_at
) VALUES
  (repeat('1', 64), 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
   'professional-retention', 'owner-retention', 'google',
   now() - interval '2 days', now() - interval '2 days'),
  (repeat('2', 64), 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
   'professional-retention', 'owner-retention', 'microsoft',
   now() - interval '2 hours', now() - interval '2 hours');

DO $ephemeral_cleanup$
DECLARE
  deleted_states bigint;
  deleted_shares bigint;
  remaining_states integer;
BEGIN
  SELECT deleted_oauth_states, deleted_qr_shares
    INTO deleted_states, deleted_shares
  FROM medora.cleanup_expired_ephemeral_data();

  IF deleted_states <> 1 OR deleted_shares <> 0 THEN
    RAISE EXCEPTION 'Unexpected cleanup counts: OAuth %, QR %', deleted_states, deleted_shares;
  END IF;

  SELECT count(*) INTO remaining_states
  FROM medora.calendar_oauth_states
  WHERE organization_id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1';

  IF remaining_states <> 1 THEN
    RAISE EXCEPTION 'Cleanup must retain recently expired OAuth state for the grace period';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.organizations
    WHERE id = 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1'
  ) THEN
    RAISE EXCEPTION 'Cleanup must not delete organization data';
  END IF;
END
$ephemeral_cleanup$;

ROLLBACK;
