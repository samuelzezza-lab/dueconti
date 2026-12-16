create unique index if not exists operator_receivables_workspace_invoice_unique_idx
on public.operator_receivables(workspace_id,lower(btrim(customer_name)),lower(btrim(invoice_number)));
