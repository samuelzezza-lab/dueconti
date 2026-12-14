-- Per-IP active monitor cap; the token itself remains the sole monitor recovery credential.
alter table public.pi_engine_monitors add column if not exists ip_hash text;
create index if not exists pi_engine_monitors_ip_active_idx on public.pi_engine_monitors(ip_hash,created_at desc) where status='active';
alter table public.pi_engine_monitors drop constraint if exists pi_engine_monitors_ip_hash_check;
alter table public.pi_engine_monitors add constraint pi_engine_monitors_ip_hash_check check (ip_hash is null or ip_hash ~ '^[0-9a-f]{64}$');
