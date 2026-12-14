-- Structured department workflows and owner bootstrap for the Operator workspace.
create or replace function private.operator_bootstrap_workspace_owner()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.created_by is distinct from auth.uid() then
    raise exception 'workspace creator must match the authenticated user';
  end if;
  insert into public.operator_memberships(workspace_id,user_id,role)
  values (new.id,new.created_by,'owner')
  on conflict (workspace_id,user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.operator_bootstrap_workspace_owner() from public, anon, authenticated;
drop trigger if exists operator_workspace_owner_bootstrap on public.operator_workspaces;
create trigger operator_workspace_owner_bootstrap after insert on public.operator_workspaces for each row execute function private.operator_bootstrap_workspace_owner();
insert into public.operator_memberships(workspace_id,user_id,role)
select w.id,w.created_by,'owner' from public.operator_workspaces w
where not exists(select 1 from public.operator_memberships m where m.workspace_id=w.id and m.user_id=w.created_by and m.role='owner')
on conflict (workspace_id,user_id) do nothing;

create table if not exists public.operator_clinic_checks (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 2 and 200),
 area text not null default 'Amministrazione' check(area in ('Amministrazione','Accoglienza','Documentazione','Struttura','Organizzazione')),
 due_date date, status text not null default 'todo' check(status in ('todo','in_progress','done','blocked')),
 notes text not null default '' check(char_length(notes)<=4000), created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists operator_clinic_checks_workspace_due_idx on public.operator_clinic_checks(workspace_id,due_date,status);
create table if not exists public.operator_receivables (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
 customer_name text not null check(char_length(btrim(customer_name)) between 2 and 160),
 invoice_number text not null check(char_length(btrim(invoice_number)) between 1 and 80),
 issue_date date not null, due_date date not null, amount_cents bigint not null check(amount_cents between 1 and 999999999999),
 status text not null default 'open' check(status in ('open','paid','disputed','cancelled')), paid_at date,
 notes text not null default '' check(char_length(notes)<=4000), created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(due_date>=issue_date), check((status='paid' and paid_at is not null) or (status<>'paid' and paid_at is null))
);
create index if not exists operator_receivables_workspace_due_idx on public.operator_receivables(workspace_id,due_date,status);
create table if not exists public.operator_purchase_requests (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.operator_workspaces(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 2 and 200), description text not null default '' check(char_length(description)<=4000),
 needed_by date, status text not null default 'draft' check(status in ('draft','collecting_quotes','review','approved','rejected','cancelled')),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,workspace_id)
);
create index if not exists operator_purchase_requests_workspace_status_idx on public.operator_purchase_requests(workspace_id,status,created_at desc);
create table if not exists public.operator_purchase_quotes (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null, request_id uuid not null,
 supplier_name text not null check(char_length(btrim(supplier_name)) between 2 and 160),
 amount_cents bigint not null check(amount_cents between 1 and 999999999999), delivery_days integer check(delivery_days is null or delivery_days between 0 and 3650),
 valid_until date, notes text not null default '' check(char_length(notes)<=3000), created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 constraint operator_purchase_quotes_request_workspace_fk foreign key(request_id,workspace_id) references public.operator_purchase_requests(id,workspace_id) on delete cascade
);
create index if not exists operator_purchase_quotes_workspace_request_idx on public.operator_purchase_quotes(workspace_id,request_id);

create or replace function private.operator_prevent_tenant_reassignment()
returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if new.workspace_id is distinct from old.workspace_id or new.created_by is distinct from old.created_by then raise exception 'workspace and creator are immutable'; end if;
 return new;
end; $$;
revoke all on function private.operator_prevent_tenant_reassignment() from public,anon,authenticated;
drop trigger if exists operator_clinic_checks_immutable_tenant on public.operator_clinic_checks;
create trigger operator_clinic_checks_immutable_tenant before update on public.operator_clinic_checks for each row execute function private.operator_prevent_tenant_reassignment();
drop trigger if exists operator_receivables_immutable_tenant on public.operator_receivables;
create trigger operator_receivables_immutable_tenant before update on public.operator_receivables for each row execute function private.operator_prevent_tenant_reassignment();
drop trigger if exists operator_purchase_requests_immutable_tenant on public.operator_purchase_requests;
create trigger operator_purchase_requests_immutable_tenant before update on public.operator_purchase_requests for each row execute function private.operator_prevent_tenant_reassignment();
drop trigger if exists operator_purchase_quotes_immutable_tenant on public.operator_purchase_quotes;
create trigger operator_purchase_quotes_immutable_tenant before update on public.operator_purchase_quotes for each row execute function private.operator_prevent_tenant_reassignment();

alter table public.operator_clinic_checks enable row level security;
alter table public.operator_receivables enable row level security;
alter table public.operator_purchase_requests enable row level security;
alter table public.operator_purchase_quotes enable row level security;
create policy "members can read clinic checks" on public.operator_clinic_checks for select to authenticated using(private.operator_is_member(workspace_id));
create policy "operators can create clinic checks" on public.operator_clinic_checks for insert to authenticated with check(private.operator_can_operate(workspace_id) and created_by=(select auth.uid()));
create policy "operators can update clinic checks" on public.operator_clinic_checks for update to authenticated using(private.operator_can_operate(workspace_id)) with check(private.operator_can_operate(workspace_id));
create policy "admins can delete clinic checks" on public.operator_clinic_checks for delete to authenticated using(private.operator_can_manage(workspace_id));
create policy "members can read receivables" on public.operator_receivables for select to authenticated using(private.operator_is_member(workspace_id));
create policy "operators can create receivables" on public.operator_receivables for insert to authenticated with check(private.operator_can_operate(workspace_id) and created_by=(select auth.uid()));
create policy "operators can update receivables" on public.operator_receivables for update to authenticated using(private.operator_can_operate(workspace_id)) with check(private.operator_can_operate(workspace_id));
create policy "admins can delete receivables" on public.operator_receivables for delete to authenticated using(private.operator_can_manage(workspace_id));
create policy "members can read purchase requests" on public.operator_purchase_requests for select to authenticated using(private.operator_is_member(workspace_id));
create policy "operators can create purchase requests" on public.operator_purchase_requests for insert to authenticated with check(private.operator_can_operate(workspace_id) and created_by=(select auth.uid()));
create policy "operators can update purchase requests" on public.operator_purchase_requests for update to authenticated using(private.operator_can_operate(workspace_id)) with check(private.operator_can_operate(workspace_id));
create policy "admins can delete purchase requests" on public.operator_purchase_requests for delete to authenticated using(private.operator_can_manage(workspace_id));
create policy "members can read purchase quotes" on public.operator_purchase_quotes for select to authenticated using(private.operator_is_member(workspace_id));
create policy "operators can create purchase quotes" on public.operator_purchase_quotes for insert to authenticated with check(private.operator_can_operate(workspace_id) and created_by=(select auth.uid()) and exists(select 1 from public.operator_purchase_requests r where r.id=request_id and r.workspace_id=workspace_id));
create policy "operators can update purchase quotes" on public.operator_purchase_quotes for update to authenticated using(private.operator_can_operate(workspace_id)) with check(private.operator_can_operate(workspace_id));
create policy "admins can delete purchase quotes" on public.operator_purchase_quotes for delete to authenticated using(private.operator_can_manage(workspace_id));
grant select,insert,update,delete on public.operator_clinic_checks,public.operator_receivables,public.operator_purchase_requests,public.operator_purchase_quotes to authenticated;
