-- Internal service-role-only check for access JWT session revocation.
create or replace function public.samuel_is_session_active(p_user_id uuid, p_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select p_user_id is not null
     and p_session_id is not null
     and exists (
       select 1 from auth.sessions s
       where s.user_id = p_user_id and s.id = p_session_id
     );
$function$;
revoke all on function public.samuel_is_session_active(uuid, uuid) from public, anon, authenticated;
grant execute on function public.samuel_is_session_active(uuid, uuid) to service_role;
