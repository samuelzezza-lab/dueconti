-- Keep exposed RPCs SECURITY INVOKER; isolate the checked recurring mutation in private schema.
create or replace function public.samuel_finance_create_shared_household(
  p_name text,
  p_display_name text
)
returns table(household_id uuid, invite_code uuid, account_id uuid)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_household_id uuid;
  v_invite_code uuid;
  v_account_id uuid;
begin
  if v_uid is null or not private.has_active_session() then
    raise exception 'Sessione scaduta. Accedi nuovamente.';
  end if;
  if length(pg_catalog.btrim(coalesce(p_name,''))) < 2 or length(pg_catalog.btrim(p_name)) > 60 then
    raise exception 'Nome del gruppo non valido.';
  end if;
  if length(pg_catalog.btrim(coalesce(p_display_name,''))) < 2 or length(pg_catalog.btrim(p_display_name)) > 50 then
    raise exception 'Inserisci il tuo nome.';
  end if;

  select h.household_id, h.invite_code
    into v_household_id, v_invite_code
    from private.fuorisede_create_household(pg_catalog.btrim(p_name), pg_catalog.btrim(p_display_name)) h;

  insert into public.samuel_finance_accounts(name, owner_user_id, household_id, account_type, created_by)
  values (pg_catalog.btrim(p_name) || ' · Bilancio', null, v_household_id, 'shared', v_uid)
  returning id into v_account_id;

  return query select v_household_id, v_invite_code, v_account_id;
end
$function$;
revoke all on function public.samuel_finance_create_shared_household(text,text) from public, anon;
grant execute on function public.samuel_finance_create_shared_household(text,text) to authenticated, service_role;

create or replace function public.samuel_finance_join_shared_household(
  p_invite_code uuid,
  p_display_name text
)
returns table(household_id uuid, account_id uuid)
language plpgsql
security invoker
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

create or replace function private.samuel_finance_record_recurring_impl(
  p_recurring_id uuid,
  p_expected_due_on date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_recurring public.samuel_finance_recurring%rowtype;
  v_next_due date;
  v_transaction_id uuid;
begin
  if v_uid is null or not private.has_active_session() then
    raise exception 'Sessione scaduta. Accedi nuovamente.';
  end if;
  if p_recurring_id is null or p_expected_due_on is null then
    raise exception 'Scadenza non valida.';
  end if;

  select * into v_recurring
    from public.samuel_finance_recurring
   where id = p_recurring_id
   for update;

  if not found or not private.samuel_finance_can_access_account(v_recurring.account_id) then
    raise exception 'Ricorrenza non disponibile.';
  end if;
  if not v_recurring.active then
    raise exception 'Questa ricorrenza è in pausa.';
  end if;
  if v_recurring.next_due_on <> p_expected_due_on then
    return pg_catalog.jsonb_build_object('processed', false, 'next_due_on', v_recurring.next_due_on);
  end if;

  v_next_due := case v_recurring.frequency
    when 'weekly' then v_recurring.next_due_on + 7
    when 'monthly' then (v_recurring.next_due_on + interval '1 month')::date
    when 'yearly' then (v_recurring.next_due_on + interval '1 year')::date
    else null
  end;
  if v_next_due is null or v_next_due <= v_recurring.next_due_on then
    raise exception 'Frequenza della ricorrenza non valida.';
  end if;

  insert into public.samuel_finance_transactions(
    account_id, created_by, transaction_type, amount, category, description, occurred_on, notes
  ) values (
    v_recurring.account_id, v_uid, v_recurring.transaction_type, v_recurring.amount,
    v_recurring.category, v_recurring.description, p_expected_due_on,
    'Registrato da movimento ricorrente'
  ) returning id into v_transaction_id;

  update public.samuel_finance_recurring
     set next_due_on = v_next_due,
         last_processed_on = p_expected_due_on,
         updated_at = pg_catalog.now()
   where id = v_recurring.id;

  return pg_catalog.jsonb_build_object('processed', true, 'transaction_id', v_transaction_id, 'next_due_on', v_next_due);
end
$function$;
revoke all on function private.samuel_finance_record_recurring_impl(uuid,date) from public, anon;
grant execute on function private.samuel_finance_record_recurring_impl(uuid,date) to authenticated, service_role;

create or replace function public.samuel_finance_record_recurring(
  p_recurring_id uuid,
  p_expected_due_on date
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.samuel_finance_record_recurring_impl(p_recurring_id, p_expected_due_on);
$function$;
revoke all on function public.samuel_finance_record_recurring(uuid,date) from public, anon;
grant execute on function public.samuel_finance_record_recurring(uuid,date) to authenticated, service_role;
