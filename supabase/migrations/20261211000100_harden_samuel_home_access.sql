-- Restrict the shared-home RPC surface to the anonymous client role only.
-- These RPCs intentionally authenticate with the high-entropy home code + bcrypt password.
-- Direct table access remains blocked by RLS and the absence of anon/authenticated table grants.
REVOKE EXECUTE ON FUNCTION public.samuel_home_create(text, text, text) FROM PUBLIC, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_join(text, text, text) FROM PUBLIC, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_data(text, text) FROM PUBLIC, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_add_task(text, text, text, text, date) FROM PUBLIC, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_toggle_task(text, text, uuid, text) FROM PUBLIC, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_add_event(text, text, text, date, time, text) FROM PUBLIC, authenticated;

GRANT EXECUTE ON FUNCTION public.samuel_home_create(text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.samuel_home_join(text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.samuel_home_data(text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.samuel_home_add_task(text, text, text, text, date) TO anon;
GRANT EXECUTE ON FUNCTION public.samuel_home_toggle_task(text, text, uuid, text) TO anon;
GRANT EXECUTE ON FUNCTION public.samuel_home_add_event(text, text, text, date, time, text) TO anon;

-- This event-trigger helper must never be callable through the public REST API.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role;

-- Cover the home_id foreign keys used by the shared-home dashboard and cleanup paths.
CREATE INDEX IF NOT EXISTS samuel_home_members_home_id_idx ON public.samuel_home_members(home_id);
CREATE INDEX IF NOT EXISTS samuel_home_tasks_home_id_idx ON public.samuel_home_tasks(home_id);
CREATE INDEX IF NOT EXISTS samuel_home_events_home_id_idx ON public.samuel_home_events(home_id);
