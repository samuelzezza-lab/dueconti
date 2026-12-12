-- Flusso multi-tenant core. This file is a migration proposal in source control;
-- it is NOT applied to the connected Supabase project by this commit.
create extension if not exists pgcrypto;

create table if not exists public.flusso_tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  vertical_id text not null default 'other',
  timezone text not null default 'Europe/Rome',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.flusso_memberships (
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','operator','viewer')),
  created_at timestamptz not null default now(),
  primary key (tenant_id,user_id)
);
create index if not exists flusso_memberships_user_idx on public.flusso_memberships(user_id);

create or replace function public.flusso_has_membership(target_tenant uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.flusso_memberships m
    where m.tenant_id = target_tenant and m.user_id = auth.uid()
  );
$$;

create or replace function public.flusso_has_role(target_tenant uuid, allowed_roles text[])
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.flusso_memberships m
    where m.tenant_id = target_tenant
      and m.user_id = auth.uid()
      and m.role = any(allowed_roles)
  );
$$;
revoke all on function public.flusso_has_membership(uuid) from public;
revoke all on function public.flusso_has_role(uuid,text[]) from public;
grant execute on function public.flusso_has_membership(uuid) to authenticated;
grant execute on function public.flusso_has_role(uuid,text[]) to authenticated;

create table if not exists public.flusso_services (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  service_key text not null,
  name text not null,
  request_type text not null check (request_type in ('appointment','consultation','site_visit','intervention','quote','callback')),
  duration_minutes integer check (duration_minutes between 5 and 1440),
  buffer_before_minutes integer not null default 0 check (buffer_before_minutes between 0 and 240),
  buffer_after_minutes integer not null default 0 check (buffer_after_minutes between 0 and 240),
  active boolean not null default true,
  preparation_text text,
  created_at timestamptz not null default now(),
  unique (tenant_id,service_key),
  unique (tenant_id,id)
);

create table if not exists public.flusso_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  service_id uuid,
  request_type text not null check (request_type in ('appointment','consultation','site_visit','intervention','quote','callback')),
  status text not null default 'new' check (status in ('new','needs_human','pending_approval','alternative_proposed','confirmed','rejected','cancelled_by_customer','cancelled_by_business','expired','closed')),
  contact_name text,
  contact_phone text,
  contact_email text,
  caller_number_source text not null default 'not_available' check (caller_number_source in ('provider_cli','customer_supplied','not_available')),
  summary text not null default '',
  operational_fields jsonb not null default '{}'::jsonb check (jsonb_typeof(operational_fields)='object'),
  preferred_start timestamptz,
  preferred_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  foreign key (tenant_id,service_id) references public.flusso_services(tenant_id,id)
);
create index if not exists flusso_requests_tenant_status_created_idx
  on public.flusso_requests(tenant_id,status,created_at desc);

create table if not exists public.flusso_appointments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  request_id uuid not null,
  service_id uuid,
  status text not null default 'pending_approval' check (status in ('pending_approval','confirmed','cancelled','completed','no_show')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'Europe/Rome',
  calendar_provider text check (calendar_provider in ('google')),
  calendar_id text,
  calendar_event_id text,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (tenant_id,request_id) references public.flusso_requests(tenant_id,id),
  foreign key (tenant_id,service_id) references public.flusso_services(tenant_id,id),
  unique (calendar_provider,calendar_id,calendar_event_id)
);
create index if not exists flusso_appointments_tenant_starts_idx
  on public.flusso_appointments(tenant_id,starts_at) where status in ('pending_approval','confirmed');

create table if not exists public.flusso_calendar_connections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null unique references public.flusso_tenants(id) on delete cascade,
  provider text not null check (provider='google'),
  provider_account_email text,
  calendar_id text not null default 'primary',
  granted_scopes text[] not null default '{}',
  refresh_token_ciphertext text not null,
  encryption_version smallint not null default 1,
  access_token_expires_at timestamptz,
  sync_token text,
  watch_channel_id text,
  watch_resource_id text,
  watch_expires_at timestamptz,
  last_synced_at timestamptz,
  status text not null default 'connected' check (status in ('connected','reauthorization_required','disconnected','error')),
  last_error_code text,
  connected_by uuid references auth.users(id) on delete set null,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.flusso_calendar_connections.refresh_token_ciphertext is
  'AES-256-GCM ciphertext created by the server with a Cloudflare secret; never store plaintext OAuth tokens. Service-role access only.';

create table if not exists public.flusso_audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_type text not null check (actor_type in ('user','system','integration')),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default now()
);
create index if not exists flusso_audit_tenant_created_idx on public.flusso_audit_events(tenant_id,created_at desc);

create table if not exists public.flusso_qr_links (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  appointment_id uuid not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (tenant_id,appointment_id) references public.flusso_appointments(tenant_id,id)
);

create table if not exists public.flusso_message_outbox (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.flusso_tenants(id) on delete cascade,
  request_id uuid,
  appointment_id uuid,
  channel text not null check (channel in ('sms','whatsapp','email','in_app')),
  purpose text not null check (purpose in ('service_update','appointment_confirmation','reminder','marketing')),
  recipient text not null,
  template_key text not null,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload)='object'),
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','cancelled')),
  provider_message_id text,
  attempts integer not null default 0 check (attempts between 0 and 20),
  next_attempt_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (tenant_id,request_id) references public.flusso_requests(tenant_id,id),
  foreign key (tenant_id,appointment_id) references public.flusso_appointments(tenant_id,id)
);
create index if not exists flusso_outbox_ready_idx on public.flusso_message_outbox(status,next_attempt_at) where status in ('queued','failed');

alter table public.flusso_tenants enable row level security;
alter table public.flusso_memberships enable row level security;
alter table public.flusso_services enable row level security;
alter table public.flusso_requests enable row level security;
alter table public.flusso_appointments enable row level security;
alter table public.flusso_calendar_connections enable row level security;
alter table public.flusso_audit_events enable row level security;
alter table public.flusso_qr_links enable row level security;
alter table public.flusso_message_outbox enable row level security;

create policy flusso_tenants_read on public.flusso_tenants for select to authenticated
using (public.flusso_has_membership(id));
create policy flusso_tenants_update on public.flusso_tenants for update to authenticated
using (public.flusso_has_role(id,array['owner','admin']))
with check (public.flusso_has_role(id,array['owner','admin']));

create policy flusso_memberships_read on public.flusso_memberships for select to authenticated
using (public.flusso_has_membership(tenant_id));
create policy flusso_memberships_manage on public.flusso_memberships for all to authenticated
using (public.flusso_has_role(tenant_id,array['owner','admin']))
with check (public.flusso_has_role(tenant_id,array['owner','admin']));

create policy flusso_services_read on public.flusso_services for select to authenticated
using (public.flusso_has_membership(tenant_id));
create policy flusso_services_manage on public.flusso_services for all to authenticated
using (public.flusso_has_role(tenant_id,array['owner','admin','operator']))
with check (public.flusso_has_role(tenant_id,array['owner','admin','operator']));

create policy flusso_requests_read on public.flusso_requests for select to authenticated
using (public.flusso_has_membership(tenant_id));
create policy flusso_requests_manage on public.flusso_requests for all to authenticated
using (public.flusso_has_role(tenant_id,array['owner','admin','operator']))
with check (public.flusso_has_role(tenant_id,array['owner','admin','operator']));

create policy flusso_appointments_read on public.flusso_appointments for select to authenticated
using (public.flusso_has_membership(tenant_id));
create policy flusso_appointments_manage on public.flusso_appointments for all to authenticated
using (public.flusso_has_role(tenant_id,array['owner','admin','operator']))
with check (public.flusso_has_role(tenant_id,array['owner','admin','operator']));

-- OAuth credentials and QR token hashes are intentionally not readable by normal authenticated users.
-- Access these tables only through authenticated server routes using the service role.
create policy flusso_audit_read on public.flusso_audit_events for select to authenticated
using (public.flusso_has_membership(tenant_id));
create policy flusso_outbox_read on public.flusso_message_outbox for select to authenticated
using (public.flusso_has_membership(tenant_id));

revoke all on public.flusso_calendar_connections from anon, authenticated;
revoke all on public.flusso_qr_links from anon, authenticated;
revoke insert, update, delete on public.flusso_audit_events from anon, authenticated;
grant select on public.flusso_audit_events to authenticated;
grant select on public.flusso_message_outbox to authenticated;
grant select, insert, update, delete on public.flusso_services, public.flusso_requests, public.flusso_appointments to authenticated;
grant select, update on public.flusso_tenants to authenticated;
grant select on public.flusso_memberships to authenticated;
