-- Sanità360 does not use pg_net. The HTTP queue was empty and no application
-- function, trigger, scheduled job, or Database Webhook depended on it.
-- Keep this migration idempotent for fresh and already-provisioned projects.
DROP EXTENSION IF EXISTS pg_net;
