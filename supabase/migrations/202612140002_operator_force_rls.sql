-- Enforce row-level security even for table owners.
-- service_role retains its explicit BYPASSRLS capability; normal authenticated sessions do not.
alter table public.operator_workspaces force row level security;
alter table public.operator_memberships force row level security;
alter table public.operator_knowledge_sources force row level security;
alter table public.operator_tasks force row level security;
alter table public.operator_approvals force row level security;
alter table public.operator_agent_runs force row level security;
alter table public.operator_audit_events force row level security;
