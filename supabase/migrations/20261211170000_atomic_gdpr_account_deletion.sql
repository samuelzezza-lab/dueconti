-- Atomic GDPR account deletion. Personal records authored by the departing user are deleted;
-- shared households are transferred to an existing member where possible.
create or replace function public.samuel_delete_account(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_household record;
  v_successor uuid;
  v_exists boolean;
begin
  if p_user_id is null then
    raise exception 'User id is required.';
  end if;

  select exists(select 1 from auth.users where id = p_user_id) into v_exists;
  if not v_exists then
    return false;
  end if;

  -- Remove rows where the account is the author, payer, uploader or a settlement party.
  delete from public.household_expenses
   where created_by = p_user_id or paid_by = p_user_id;
  delete from public.household_receipts
   where uploaded_by = p_user_id or paid_by = p_user_id;
  delete from public.household_settlements
   where created_by = p_user_id or from_user = p_user_id or to_user = p_user_id;

  -- Remove the departing user's own finance entries and personal accounts.
  delete from public.samuel_finance_transactions where created_by = p_user_id;
  delete from public.samuel_finance_budgets where created_by = p_user_id;
  delete from public.samuel_finance_goals where created_by = p_user_id;
  delete from public.samuel_finance_recurring where created_by = p_user_id;
  delete from public.samuel_finance_accounts where owner_user_id = p_user_id;

  -- Shared finance accounts authored by the user are reassigned to the household owner.
  update public.samuel_finance_accounts a
     set created_by = h.created_by
    from public.households h
   where a.household_id = h.id
     and a.created_by = p_user_id
     and h.created_by <> p_user_id;

  -- Transfer ownership of each household to another existing member.
  for v_household in
    select id from public.households where created_by = p_user_id
  loop
    select user_id into v_successor
      from public.household_members
     where household_id = v_household.id and user_id <> p_user_id
     order by joined_at, user_id
     limit 1;

    if v_successor is null then
      delete from public.household_settlements where household_id = v_household.id;
      delete from public.household_receipts where household_id = v_household.id;
      delete from public.household_expenses where household_id = v_household.id;
      delete from public.households where id = v_household.id;
    else
      update public.households set created_by = v_successor, updated_at = pg_catalog.now()
       where id = v_household.id;
      update public.household_members set role = 'owner'
       where household_id = v_household.id and user_id = v_successor;
    end if;
  end loop;

  -- Any remaining shared accounts that still reference the departing creator
  -- have no valid household owner and must be removed with their dependent data.
  delete from public.samuel_finance_accounts
   where created_by = p_user_id;

  -- Delete the Auth row in this same database transaction. FK cascades remove
  -- sessions, identities, username mapping, profile and memberships.
  delete from auth.users where id = p_user_id;
  return true;
end
$function$;

revoke all on function public.samuel_delete_account(uuid) from public, anon, authenticated;
grant execute on function public.samuel_delete_account(uuid) to service_role;
