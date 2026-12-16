drop trigger if exists operator_workspace_bootstrap_owner on public.operator_workspaces;
drop function if exists private.operator_bootstrap_owner();
drop index if exists public.operator_audit_events_workspace_created_idx;
