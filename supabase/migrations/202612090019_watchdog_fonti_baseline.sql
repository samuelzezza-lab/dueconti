create table if not exists public.watchdog_normativo_fonti (
 codice text primary key,
 ente text not null,
 fonte_url text not null check(fonte_url ~ '^https://'),
 fingerprint text,
 ultimo_controllo timestamptz,
 ultimo_http_status integer,
 attivo boolean not null default true,
 aggiornato_il timestamptz not null default now()
);
alter table public.watchdog_normativo_fonti enable row level security;
revoke all on public.watchdog_normativo_fonti from anon,authenticated;
grant select,insert,update on public.watchdog_normativo_fonti to service_role;
