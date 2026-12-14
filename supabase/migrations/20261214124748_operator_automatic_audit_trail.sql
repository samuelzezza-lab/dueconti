create or replace function private.operator_write_audit_event()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  row_data jsonb;
  wid uuid;
  entity_id text;
  event_name text;
  safe_details jsonb;
begin
  row_data := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  wid := (row_data->>'workspace_id')::uuid;
  entity_id := row_data->>'id';
  event_name := lower(tg_table_name)||'.'||lower(tg_op);
  safe_details := jsonb_strip_nulls(jsonb_build_object('status',row_data->>'status','department',row_data->>'department','area',row_data->>'area'));
  insert into public.operator_audit_events(workspace_id,actor_id,event_type,entity_type,entity_id,outcome,details)
  values(wid,auth.uid(),event_name,tg_table_name,entity_id,'success',safe_details);
  return case when tg_op='DELETE' then old else new end;
end;
$$;
revoke all on function private.operator_write_audit_event() from public,anon,authenticated;
drop trigger if exists operator_tasks_audit on public.operator_tasks;
create trigger operator_tasks_audit after insert or update or delete on public.operator_tasks for each row execute function private.operator_write_audit_event();
drop trigger if exists operator_clinic_checks_audit on public.operator_clinic_checks;
create trigger operator_clinic_checks_audit after insert or update or delete on public.operator_clinic_checks for each row execute function private.operator_write_audit_event();
drop trigger if exists operator_receivables_audit on public.operator_receivables;
create trigger operator_receivables_audit after insert or update or delete on public.operator_receivables for each row execute function private.operator_write_audit_event();
drop trigger if exists operator_purchase_requests_audit on public.operator_purchase_requests;
create trigger operator_purchase_requests_audit after insert or update or delete on public.operator_purchase_requests for each row execute function private.operator_write_audit_event();
drop trigger if exists operator_purchase_quotes_audit on public.operator_purchase_quotes;
create trigger operator_purchase_quotes_audit after insert or update or delete on public.operator_purchase_quotes for each row execute function private.operator_write_audit_event();
create index if not exists operator_audit_events_workspace_created_idx on public.operator_audit_events(workspace_id,created_at desc);
