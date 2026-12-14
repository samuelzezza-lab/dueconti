-- Cover operator foreign keys to keep joins and tenant cleanup efficient.
create index if not exists operator_agent_runs_task_id_idx on public.operator_agent_runs(task_id);
create index if not exists operator_approvals_decided_by_idx on public.operator_approvals(decided_by);
create index if not exists operator_approvals_requested_by_idx on public.operator_approvals(requested_by);
create index if not exists operator_approvals_task_id_idx on public.operator_approvals(task_id);
create index if not exists operator_audit_events_actor_id_idx on public.operator_audit_events(actor_id);
create index if not exists operator_knowledge_sources_created_by_idx on public.operator_knowledge_sources(created_by);
create index if not exists operator_knowledge_sources_reviewed_by_idx on public.operator_knowledge_sources(reviewed_by);
create index if not exists operator_memberships_user_id_idx on public.operator_memberships(user_id);
create index if not exists operator_tasks_assigned_to_idx on public.operator_tasks(assigned_to);
create index if not exists operator_tasks_created_by_idx on public.operator_tasks(created_by);
create index if not exists operator_workspaces_created_by_idx on public.operator_workspaces(created_by);
