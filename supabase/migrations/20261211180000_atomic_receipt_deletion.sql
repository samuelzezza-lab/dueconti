-- Delete a receipt and its linked expense atomically under the caller's RLS policies.
create or replace function public.fuorisede_delete_receipt(p_receipt_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_expense_id uuid;
begin
  select r.expense_id into v_expense_id
  from public.household_receipts r
  where r.id = p_receipt_id;

  if not found then return false; end if;

  delete from public.household_receipts where id = p_receipt_id;
  if v_expense_id is not null then
    delete from public.household_expenses where id = v_expense_id;
  end if;
  return true;
end
$function$;
revoke all on function public.fuorisede_delete_receipt(uuid) from public, anon;
grant execute on function public.fuorisede_delete_receipt(uuid) to authenticated;
