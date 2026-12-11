-- Ensure each household has at most one shared finance account and join/create it atomically.
create unique index if not exists samuel_finance_accounts_one_shared_per_household
on public.samuel_finance_accounts(household_id)
where household_id is not null and account_type = 'shared';

create or replace function public.samuel_finance_join_shared_household(
  p_invite_code uuid,
  p_display_name text
)
returns table(household_id uuid, account_id uuid)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_household_id uuid;
  v_account_id uuid;
begin
  if v_uid is null or not private.has_active_session() then
    raise exception 'Sessione scaduta. Accedi nuovamente.';
  end if;

  select private.fuorisede_join_household(p_invite_code, p_display_name)
    into v_household_id;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_household_id::text, 0));

  select a.id into v_account_id
    from public.samuel_finance_accounts a
   where a.household_id = v_household_id
     and a.account_type = 'shared'
   limit 1
   for update;

  if v_account_id is null then
    insert into public.samuel_finance_accounts(name, owner_user_id, household_id, account_type, created_by)
    values ('Bilancio condiviso', null, v_household_id, 'shared', v_uid)
    on conflict (household_id) where household_id is not null and account_type = 'shared'
    do nothing
    returning id into v_account_id;
  end if;

  if v_account_id is null then
    select a.id into v_account_id
      from public.samuel_finance_accounts a
     where a.household_id = v_household_id
       and a.account_type = 'shared'
     limit 1;
  end if;

  if v_account_id is null then raise exception 'Non è stato possibile aprire il bilancio condiviso.'; end if;
  return query select v_household_id, v_account_id;
end
$function$;
revoke all on function public.samuel_finance_join_shared_household(uuid,text) from public, anon;
grant execute on function public.samuel_finance_join_shared_household(uuid,text) to authenticated, service_role;
