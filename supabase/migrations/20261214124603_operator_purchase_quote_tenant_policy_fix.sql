drop policy if exists "operators can create purchase quotes" on public.operator_purchase_quotes;
create policy "operators can create purchase quotes" on public.operator_purchase_quotes
for insert to authenticated
with check (
  private.operator_can_operate(operator_purchase_quotes.workspace_id)
  and operator_purchase_quotes.created_by=(select auth.uid())
  and exists (
    select 1 from public.operator_purchase_requests r
    where r.id=operator_purchase_quotes.request_id
      and r.workspace_id=operator_purchase_quotes.workspace_id
  )
);
