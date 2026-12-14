-- Operator core: tenant-scoped operational memory, approvals and audit trail.
-- Additive migration. Does not alter existing application tables.
create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists public.operator_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.operator_memberships (
  workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','operator','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.operator_knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
  department text not null check (department in ('clinic_ops','incasso','buyer','general')),
  title text not null check (char_length(title) between 1 and 240),
  source_type text not null check (source_type in ('procedure','template','policy','imported_document')),
  content text not null check (char_length(content) <= 100000),
  content_sha256 text not null,
  trust_level text not null default 'unverified' check (trust_level in ('unverified','reviewed','approved')),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  created_by uuid not null references auth.users(id) on delete restrict,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, content_sha256)
);

create table if not exists public.operator_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
  department text not null check (department in ('clinic_ops','incasso','buyer')),
  title text not null check (char_length(title) between 1 and 240),
  description text not null default '' check (char_length(description) <= 12000),
  status text not null default 'queued' check (status in ('queued','running','needs_approval','completed','failed','cancelled')),
  priority smallint not null default 3 check (priority between 1 and 5),
  created_by uuid not null references auth.users(id) on delete restrict,
  assigned_to uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.operator_approvals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
  task_id uuid references public.operator_tasks(id) on delete set null,
  action_type text not null check (action_type in ('send_message','issue_invoice','record_payment','place_order','delete_business_record')),
  payload jsonb not null,
  payload_sha256 text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired','consumed')),
  requested_by uuid not null references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  decided_at timestamptz,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);

create table if not exists public.operator_agent_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
  task_id uuid references public.operator_tasks(id) on delete set null,
  prompt_version text not null,
  model_provider text not null,
  model_name text not null,
  input_sha256 text not null,
  output_sha256 text,
  status text not null check (status in ('started','succeeded','failed','blocked')),
  token_input integer check (token_input is null or token_input >= 0),
  token_output integer check (token_output is null or token_output >= 0),
  error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.operator_audit_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (char_length(event_type) between 1 and 100),
  entity_type text not null check (char_length(entity_type) between 1 and 80),
  entity_id text,
  outcome text not null check (outcome in ('success','denied','failed','pending')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists operator_tasks_workspace_status_idx on public.operator_tasks(workspace_id,status,created_at desc);
create index if not exists operator_knowledge_active_idx on public.operator_knowledge_sources(workspace_id,department,status,trust_level);
create index if not exists operator_approvals_pending_idx on public.operator_approvals(workspace_id,status,expires_at);
create index if not exists operator_runs_workspace_created_idx on public.operator_agent_runs(workspace_id,created_at desc);
create index if not exists operator_audit_workspace_created_idx on public.operator_audit_events(workspace_id,created_at desc);

-- Private SECURITY DEFINER helpers are required to read membership rows without recursive RLS.
-- They live outside exposed schemas, use a fixed search_path and derive identity from auth.uid().
create or replace function private.operator_is_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path = pg_catalog
as $$ select exists (select 1 from public.operator_memberships m where m.workspace_id = target_workspace and m.user_id = auth.uid()); $$;

create or replace function private.operator_can_manage(target_workspace uuid)
returns boolean language sql stable security definer set search_path = pg_catalog
as $$ select exists (select 1 from public.operator_memberships m where m.workspace_id = target_workspace and m.user_id = auth.uid() and m.role in ('owner','admin')); $$;

create or replace function private.operator_can_operate(target_workspace uuid)
returns boolean language sql stable security definer set search_path = pg_catalog
as $$ select exists (select 1 from public.operator_memberships m where m.workspace_id = target_workspace and m.user_id = auth.uid() and m.role in ('owner','admin','operator')); $$;

-- Atomically bootstrap the creator as first owner; clients cannot self-assign owner.
create or replace function private.operator_bootstrap_owner()
returns trigger language plpgsql security definer set search_path = pg_catalog
as $$
begin
  insert into public.operator_memberships(workspace_id,user_id,role)
  values (new.id,new.created_by,'owner');
  return new;
end;
$$;

revoke all on function private.operator_bootstrap_owner() from public, anon, authenticated;
revoke all on function private.operator_is_member(uuid), private.operator_can_manage(uuid), private.operator_can_operate(uuid) from public, anon;
grant execute on function private.operator_is_member(uuid), private.operator_can_manage(uuid), private.operator_can_operate(uuid) to authenticated;
create trigger operator_workspace_bootstrap_owner
  after insert on public.operator_workspaces
  for each row execute function private.operator_bootstrap_owner();

alter table public.operator_workspaces enable row level security;
alter table public.operator_memberships enable row level security;
alter table public.operator_knowledge_sources enable row level security;
alter table public.operator_tasks enable row level security;
alter table public.operator_approvals enable row level security;
alter table public.operator_agent_runs enable row level security;
alter table public.operator_audit_events enable row level security;

create policy "workspace members can read workspace" on public.operator_workspaces for select to authenticated using (private.operator_is_member(id));
create policy "authenticated users can create workspace" on public.operator_workspaces for insert to authenticated with check (created_by = (select auth.uid()));
create policy "workspace admins can update workspace" on public.operator_workspaces for update to authenticated using (private.operator_can_manage(id)) with check (private.operator_can_manage(id));

create policy "members can read memberships" on public.operator_memberships for select to authenticated using (private.operator_is_member(workspace_id));
create policy "admins can add memberships" on public.operator_memberships for insert to authenticated with check (private.operator_can_manage(workspace_id) and role <> 'owner');
create policy "admins can update memberships" on public.operator_memberships for update to authenticated using (private.operator_can_manage(workspace_id) and role <> 'owner') with check (private.operator_can_manage(workspace_id) and role <> 'owner');
create policy "admins can remove memberships" on public.operator_memberships for delete to authenticated using (private.operator_can_manage(workspace_id) and role <> 'owner');

create policy "members can read knowledge" on public.operator_knowledge_sources for select to authenticated using (private.operator_is_member(workspace_id));
create policy "operators can add knowledge" on public.operator_knowledge_sources for insert to authenticated with check (private.operator_can_operate(workspace_id) and created_by = (select auth.uid()) and trust_level = 'unverified' and status = 'draft');
create policy "admins can update knowledge" on public.operator_knowledge_sources for update to authenticated using (private.operator_can_manage(workspace_id)) with check (private.operator_can_manage(workspace_id));
create policy "admins can delete knowledge" on public.operator_knowledge_sources for delete to authenticated using (private.operator_can_manage(workspace_id));

create policy "members can read tasks" on public.operator_tasks for select to authenticated using (private.operator_is_member(workspace_id));
create policy "operators can create tasks" on public.operator_tasks for insert to authenticated with check (private.operator_can_operate(workspace_id) and created_by = (select auth.uid()) and status = 'queued');
create policy "operators can update tasks" on public.operator_tasks for update to authenticated using (private.operator_can_operate(operator_tasks.workspace_id)) with check (private.operator_can_operate(operator_tasks.workspace_id));

create policy "members can read approvals" on public.operator_approvals for select to authenticated using (private.operator_is_member(workspace_id));
create policy "operators can request approvals" on public.operator_approvals for insert to authenticated with check (private.operator_can_operate(workspace_id) and requested_by = (select auth.uid()) and status = 'pending');
create policy "admins can decide approvals" on public.operator_approvals for update to authenticated using (private.operator_can_manage(operator_approvals.workspace_id) and status = 'pending' and requested_by <> (select auth.uid())) with check (private.operator_can_manage(operator_approvals.workspace_id) and status in ('approved','rejected','expired') and decided_by = (select auth.uid()) and requested_by <> (select auth.uid()));

create policy "members can read own workspace runs" on public.operator_agent_runs for select to authenticated using (private.operator_is_member(workspace_id));
create policy "members can read audit" on public.operator_audit_events for select to authenticated using (private.operator_is_member(workspace_id));

-- Narrow column grants prevent tenant reassignment and mutation of approved payloads.
revoke all on public.operator_workspaces, public.operator_memberships, public.operator_knowledge_sources, public.operator_tasks, public.operator_approvals, public.operator_agent_runs, public.operator_audit_events from public, anon, authenticated;
grant select on public.operator_workspaces, public.operator_memberships, public.operator_knowledge_sources, public.operator_tasks, public.operator_approvals, public.operator_agent_runs, public.operator_audit_events to authenticated;
grant insert (name,created_by) on public.operator_workspaces to authenticated;
grant update (name,updated_at) on public.operator_workspaces to authenticated;
grant insert (workspace_id,user_id,role) on public.operator_memberships to authenticated;
grant update (role) on public.operator_memberships to authenticated;
grant delete on public.operator_memberships to authenticated;
grant insert (workspace_id,department,title,source_type,content,content_sha256,trust_level,status,created_by) on public.operator_knowledge_sources to authenticated;
grant update (department,title,source_type,content,content_sha256,trust_level,status,reviewed_by,reviewed_at,updated_at) on public.operator_knowledge_sources to authenticated;
grant delete on public.operator_knowledge_sources to authenticated;
grant insert (workspace_id,department,title,description,status,priority,created_by,assigned_to,due_at) on public.operator_tasks to authenticated;
grant update (department,title,description,status,priority,assigned_to,due_at,updated_at) on public.operator_tasks to authenticated;
grant insert (workspace_id,task_id,action_type,payload,payload_sha256,requested_by,expires_at) on public.operator_approvals to authenticated;
grant update (status,decided_by,decided_at) on public.operator_approvals to authenticated;
grant usage, select on sequence public.operator_audit_events_id_seq to service_role;
grant all on public.operator_agent_runs, public.operator_audit_events to service_role;
grant all on public.operator_workspaces, public.operator_memberships, public.operator_knowledge_sources, public.operator_tasks, public.operator_approvals to service_role;
