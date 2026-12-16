-- Revoke every refreshable session after an account password reset.
create or replace function public.samuel_revoke_user_sessions(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $function$
  delete from auth.sessions where user_id = p_user_id;
$function$;
revoke all on function public.samuel_revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.samuel_revoke_user_sessions(uuid) to service_role;
