-- Execute the checked recurring transaction RPC as its owner so shared-house members can process shared rows.
create or replace function public.samuel_finance_record_recurring(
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
revoke all on function public.samuel_finance_record_recurring(uuid,date) from public, anon;
grant execute on function public.samuel_finance_record_recurring(uuid,date) to authenticated, service_role;
