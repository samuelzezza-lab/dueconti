create table if not exists public.radar_collector_auth (
 id integer primary key check(id=1),
 token_hash text not null,
 updated_at timestamptz not null default now()
);
alter table public.radar_collector_auth enable row level security;
revoke all on public.radar_collector_auth from anon,authenticated;
grant all on public.radar_collector_auth to service_role;
