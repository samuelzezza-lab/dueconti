-- Invalidate access JWTs immediately when their refreshable auth.sessions row is revoked.
create or replace function private.has_active_session()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select auth.uid()) is not null
    and nullif((select auth.jwt() ->> 'session_id'), '') is not null
    and exists (
      select 1
      from auth.sessions s
      where s.id = ((select auth.jwt() ->> 'session_id'))::uuid
        and s.user_id = (select auth.uid())
    );
$function$;
revoke all on function private.has_active_session() from public, anon;
grant execute on function private.has_active_session() to authenticated, service_role;

create or replace function private.is_household_member(p_household_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select private.has_active_session() and (select auth.uid()) is not null and exists (
    select 1 from public.household_members hm
    where hm.household_id = p_household_id and hm.user_id = (select auth.uid())
  );
$function$;

create or replace function private.samuel_finance_can_access_account(p_account_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select private.has_active_session() and (select auth.uid()) is not null and exists (
    select 1 from public.samuel_finance_accounts a
    where a.id = p_account_id
      and (a.owner_user_id = (select auth.uid()) or (a.household_id is not null and private.is_household_member(a.household_id)))
  );
$function$;

create or replace function private.can_view_fuorisede_profile(p_profile_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select private.has_active_session() and (select auth.uid()) is not null and (
    p_profile_id = (select auth.uid())
    or exists (
      select 1 from public.household_members mine
      join public.household_members theirs on theirs.household_id = mine.household_id
      where mine.user_id = (select auth.uid()) and theirs.user_id = p_profile_id
    )
  );
$function$;

-- Add session validation to every authenticated-only policy in the exposed public schema.
do $policy_guard$
declare
  p record;
  v_using text;
  v_check text;
begin
  for p in
    select n.nspname, c.relname, pol.polname, pol.polrelid, pol.polqual, pol.polwithcheck
    from pg_catalog.pg_policy pol
    join pg_catalog.pg_class c on c.oid = pol.polrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and pol.polroles @> array[(select oid from pg_catalog.pg_roles where rolname = 'authenticated')]::oid[]
      and not pol.polroles @> array[(select oid from pg_catalog.pg_roles where rolname = 'anon')]::oid[]
  loop
    v_using := case when p.polqual is null then null else pg_catalog.pg_get_expr(p.polqual, p.polrelid) end;
    v_check := case when p.polwithcheck is null then null else pg_catalog.pg_get_expr(p.polwithcheck, p.polrelid) end;

    if v_using is not null and position('has_active_session' in v_using) = 0 then
      v_using := '(' || v_using || ') AND private.has_active_session()';
    end if;
    if v_check is not null and position('has_active_session' in v_check) = 0 then
      v_check := '(' || v_check || ') AND private.has_active_session()';
    end if;

    if v_using is not null and v_check is not null then
      execute pg_catalog.format('alter policy %I on %I.%I using (%s) with check (%s)', p.polname, p.nspname, p.relname, v_using, v_check);
    elsif v_using is not null then
      execute pg_catalog.format('alter policy %I on %I.%I using (%s)', p.polname, p.nspname, p.relname, v_using);
    elsif v_check is not null then
      execute pg_catalog.format('alter policy %I on %I.%I with check (%s)', p.polname, p.nspname, p.relname, v_check);
    end if;
  end loop;
end
$policy_guard$;

revoke all on function private.is_household_member(uuid) from public, anon;
grant execute on function private.is_household_member(uuid) to authenticated, service_role;
revoke all on function private.samuel_finance_can_access_account(uuid) from public, anon;
grant execute on function private.samuel_finance_can_access_account(uuid) to authenticated, service_role;
revoke all on function private.can_view_fuorisede_profile(uuid) from public, anon;
grant execute on function private.can_view_fuorisede_profile(uuid) to authenticated, service_role;

