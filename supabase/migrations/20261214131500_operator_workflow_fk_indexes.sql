create index if not exists operator_clinic_checks_created_by_idx on public.operator_clinic_checks(created_by);
create index if not exists operator_purchase_quotes_created_by_idx on public.operator_purchase_quotes(created_by);
create index if not exists operator_purchase_quotes_request_workspace_fk_idx on public.operator_purchase_quotes(request_id, workspace_id);
create index if not exists operator_purchase_requests_created_by_idx on public.operator_purchase_requests(created_by);
create index if not exists operator_receivables_created_by_idx on public.operator_receivables(created_by);
