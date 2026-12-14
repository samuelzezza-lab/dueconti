create table if not exists public.pi_engine_push_deliveries (
 id uuid primary key default gen_random_uuid(),
 notification_id uuid not null references public.pi_engine_notifications(id) on delete cascade,
 subscription_id uuid not null references public.pi_engine_push_subscriptions(id) on delete cascade,
 status text not null default 'queued' check (status in ('queued','sent','failed')),
 attempts integer not null default 0 check (attempts >= 0),
 next_attempt_at timestamptz not null default now(),
 sent_at timestamptz,
 error_code text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (notification_id,subscription_id)
);
create index if not exists pi_engine_push_deliveries_due_idx on public.pi_engine_push_deliveries(status,next_attempt_at);
alter table public.pi_engine_push_deliveries enable row level security;
revoke all on public.pi_engine_push_deliveries from public,anon,authenticated;
grant all on public.pi_engine_push_deliveries to service_role;
