-- Expose shared-home operations only through the rate-limited Edge Function.
REVOKE EXECUTE ON FUNCTION public.samuel_home_create(text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_join(text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_data(text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_add_task(text, text, text, text, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_toggle_task(text, text, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_add_event(text, text, text, date, time, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.samuel_home_add_rotation(text, text, text, text, date, integer) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.samuel_home_create(text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.samuel_home_join(text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.samuel_home_data(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.samuel_home_add_task(text, text, text, text, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.samuel_home_toggle_task(text, text, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.samuel_home_add_event(text, text, text, date, time, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.samuel_home_add_rotation(text, text, text, text, date, integer) TO service_role;
