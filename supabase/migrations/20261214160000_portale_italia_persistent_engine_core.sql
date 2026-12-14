-- Persistent Portale Italia engine. Additive only; does not alter legacy app tables.
create table if not exists public.pi_engine_sources (
 id uuid primary key default gen_random_uuid(),
 source_key text not null unique check (char_length(source_key) between 2 and 100),
 name text not null check (char_length(name) between 2 and 180),
 category text not null check (category in ('offers','appointments','price_watch','refunds')),
 connector text not null check (connector in ('prezzi_in_vista','official_directory','json_feed','public_search','manual')),
 base_url text not null check (base_url ~ '^https://'),
 terms_url text,
 permission_status text not null default 'pending_review' check (permission_status in ('approved_limited','pending_review','blocked')),
 enabled boolean not null default false,
 interval_minutes integer not null default 60 check (interval_minutes between 5 and 10080),
 config jsonb not null default '{}'::jsonb,
 last_checked_at timestamptz,
 next_check_at timestamptz not null default now(),
 last_status text,
 last_error_code text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.pi_engine_monitors (
 id uuid primary key default gen_random_uuid(),
 access_token_hash text not null unique,
 monitor_type text not null check (monitor_type in ('offer','price','appointment')),
 query jsonb not null,
 status text not null default 'active' check (status in ('active','paused','deleted','expired')),
 interval_minutes integer not null default 60 check (interval_minutes between 5 and 10080),
 next_check_at timestamptz not null default now(),
 last_checked_at timestamptz,
 expires_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.pi_engine_observations (
 id uuid primary key default gen_random_uuid(),
 source_id uuid not null references public.pi_engine_sources(id) on delete restrict,
 observation_type text not null check (observation_type in ('offer','price','availability','appointment_info','refund_rule')),
 external_key text not null,
 title text not null,
 payload jsonb not null default '{}'::jsonb,
 source_url text not null check (source_url ~ '^https://'),
 observed_at timestamptz not null default now(),
 valid_until timestamptz,
 verification_status text not null default 'unverified' check (verification_status in ('unverified','verified','stale','rejected')),
 checksum text not null,
 created_at timestamptz not null default now(),
 unique (source_id, external_key, checksum)
);
create table if not exists public.pi_engine_events (
 id uuid primary key default gen_random_uuid(),
 monitor_id uuid not null references public.pi_engine_monitors(id) on delete cascade,
 observation_id uuid references public.pi_engine_observations(id) on delete set null,
 event_key text not null,
 title text not null,
 message text not null,
 payload jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 unique (monitor_id, event_key)
);
create table if not exists public.pi_engine_notifications (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.pi_engine_events(id) on delete cascade,
 channel text not null check (channel in ('in_app','email','push')),
 status text not null default 'queued' check (status in ('queued','sent','failed','suppressed')),
 attempts integer not null default 0 check (attempts >= 0),
 next_attempt_at timestamptz not null default now(),
 sent_at timestamptz,
 error_code text,
 created_at timestamptz not null default now(),
 unique (event_id, channel)
);
create table if not exists public.pi_engine_runs (
 id uuid primary key default gen_random_uuid(),
 source_id uuid references public.pi_engine_sources(id) on delete set null,
 monitor_id uuid references public.pi_engine_monitors(id) on delete set null,
 status text not null check (status in ('running','succeeded','partial','failed','skipped')),
 started_at timestamptz not null default now(),
 completed_at timestamptz,
 fetched_count integer not null default 0 check (fetched_count >= 0),
 inserted_count integer not null default 0 check (inserted_count >= 0),
 error_code text,
 diagnostics jsonb not null default '{}'::jsonb
);
create index if not exists pi_engine_sources_due_idx on public.pi_engine_sources(enabled,next_check_at) where enabled;
create index if not exists pi_engine_monitors_due_idx on public.pi_engine_monitors(status,next_check_at) where status='active';
create index if not exists pi_engine_observations_source_time_idx on public.pi_engine_observations(source_id,observed_at desc);
create index if not exists pi_engine_events_monitor_time_idx on public.pi_engine_events(monitor_id,created_at desc);
create index if not exists pi_engine_notifications_queue_idx on public.pi_engine_notifications(status,next_attempt_at) where status='queued';
create index if not exists pi_engine_runs_started_idx on public.pi_engine_runs(started_at desc);
alter table public.pi_engine_sources enable row level security;
alter table public.pi_engine_monitors enable row level security;
alter table public.pi_engine_observations enable row level security;
alter table public.pi_engine_events enable row level security;
alter table public.pi_engine_notifications enable row level security;
alter table public.pi_engine_runs enable row level security;
revoke all on public.pi_engine_sources, public.pi_engine_monitors, public.pi_engine_observations, public.pi_engine_events, public.pi_engine_notifications, public.pi_engine_runs from public, anon, authenticated;
insert into public.pi_engine_sources(source_key,name,category,connector,base_url,terms_url,permission_status,enabled,interval_minutes,config)
values ('prezzi-in-vista-offers','Prezzi in Vista — offerte volantini','offers','prezzi_in_vista','https://www.prezzinvista.it/api/v1/offers','https://www.prezzinvista.it/condizioni-uso/','approved_limited',true,60,'{"attribution_required":true,"deep_link_required":true,"bulk_archive_forbidden":true,"coverage":"Italian flyer offers only"}'::jsonb)
on conflict (source_key) do update set name=excluded.name, terms_url=excluded.terms_url, config=excluded.config, permission_status=excluded.permission_status, enabled=true;
insert into public.pi_engine_sources(source_key,name,category,connector,base_url,terms_url,permission_status,enabled,interval_minutes,config)
values ('official-appointment-directories','Portali ufficiali di prenotazione','appointments','official_directory','https://www.salute.gov.it/','https://www.salute.gov.it/','pending_review',false,1440,'{"slot_data":"not_available_without_authorized_api_or_feed","no_private_agenda_access":true}'::jsonb)
on conflict (source_key) do nothing;
create or replace function public.pi_engine_claim_due_monitors(p_limit integer default 25)
returns setof public.pi_engine_monitors
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
 return query
 with due as (
  select id from public.pi_engine_monitors
  where status='active' and next_check_at <= now()
    and (expires_at is null or expires_at > now())
  order by next_check_at asc
  for update skip locked
  limit greatest(1,least(coalesce(p_limit,25),100))
 )
 update public.pi_engine_monitors m
 set next_check_at=now()+make_interval(mins=>greatest(5,least(m.interval_minutes,1440))),
     updated_at=now()
 from due where m.id=due.id returning m.*;
end;
$$;
revoke all on function public.pi_engine_claim_due_monitors(integer) from public, anon, authenticated;
grant execute on function public.pi_engine_claim_due_monitors(integer) to service_role;
