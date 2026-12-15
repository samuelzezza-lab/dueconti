-- Privacy-first booking foundation. No plaintext personal or health data is stored in application tables or queue messages.
create table if not exists public.booking_connector_registry (
 connector_key text primary key check (char_length(connector_key) between 2 and 100),
 display_name text not null check (char_length(display_name) between 2 and 160),
 category text not null check (category in ('STANDARD','HEALTH')),
 adapter_kind text not null check (adapter_kind in ('API','WEB_BOT','MANUAL')),
 approval_status text not null default 'pending_review' check (approval_status in ('pending_review','approved','blocked')),
 enabled boolean not null default false,
 allowed_domains text[] not null default '{}',
 policy_url text,
 requires_user_otp boolean not null default false,
 requires_human_final_confirmation boolean not null default true,
 updated_at timestamptz not null default now()
);

create table if not exists public.consent_logs (
 consent_id uuid primary key default gen_random_uuid(),
 anonymous_hash text not null check (anonymous_hash ~ '^[a-f0-9]{64}$'),
 category text not null check (category in ('STANDARD','HEALTH')),
 "timestamp" timestamptz not null default now(),
 ip_hash text not null check (ip_hash ~ '^[a-f0-9]{64}$'),
 policy_version text not null check (char_length(policy_version) between 1 and 40),
 mandate_text text not null check (char_length(mandate_text) between 20 and 2000),
 mandate_accepted boolean not null check (mandate_accepted),
 health_consent boolean not null default false,
 check ((category='HEALTH' and health_consent) or (category='STANDARD' and not health_consent))
);
create index if not exists consent_logs_timestamp_idx on public.consent_logs("timestamp" desc);

create table if not exists public.booking_jobs (
 job_id uuid primary key default gen_random_uuid(),
 consent_id uuid not null references public.consent_logs(consent_id) on delete restrict,
 connector_key text not null references public.booking_connector_registry(connector_key) on delete restrict,
 category text not null check (category in ('STANDARD','HEALTH')),
 status text not null default 'QUEUED' check (status in ('QUEUED','SEARCHING_SLOT','WAITING_USER_OTP','CONFIRMED','FAILED','EXPIRED')),
 encrypted_payload text not null check (char_length(encrypted_payload) between 40 and 24000),
 encrypted_receipt text,
 failure_code text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '30 minutes'),
 check (expires_at <= created_at + interval '30 minutes'),
 check (encrypted_receipt is null or char_length(encrypted_receipt) <= 24000)
);
create index if not exists booking_jobs_expiry_idx on public.booking_jobs(expires_at);
create index if not exists booking_jobs_status_idx on public.booking_jobs(status,created_at);

alter table public.booking_connector_registry enable row level security;
alter table public.consent_logs enable row level security;
alter table public.booking_jobs enable row level security;
revoke all on public.booking_connector_registry, public.consent_logs, public.booking_jobs from public, anon, authenticated;

DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pgmq.list_queues() WHERE queue_name='booking_jobs') THEN
  PERFORM pgmq.create('booking_jobs');
 END IF;
END $$;

create or replace function public.cleanup_expired_booking_jobs()
returns integer
language plpgsql
set search_path = pg_catalog, public, pgmq
as $$
declare
 v_count integer := 0;
 v_message record;
 v_deleted integer := 0;
begin
 for v_message in select msg_id from pgmq.q_booking_jobs where enqueued_at < now() - interval '30 minutes' loop
  perform pgmq.delete('booking_jobs', v_message.msg_id);
  v_count := v_count + 1;
 end loop;
 delete from public.booking_jobs where expires_at <= now();
 get diagnostics v_deleted = row_count;
 return v_count + v_deleted;
end;
$$;
revoke all on function public.cleanup_expired_booking_jobs() from public, anon, authenticated;

DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='portale-booking-zero-retention-cleanup') THEN
  PERFORM cron.schedule('portale-booking-zero-retention-cleanup','*/5 * * * *','select public.cleanup_expired_booking_jobs();');
 END IF;
END $$;
