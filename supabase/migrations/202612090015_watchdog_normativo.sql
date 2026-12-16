create table if not exists public.watchdog_normativo_eventi (
 id uuid primary key default gen_random_uuid(),
 fonte_codice text not null,
 fonte_url text not null,
 titolo text not null,
 fingerprint text not null,
 rilevato_il timestamptz not null default now(),
 stato text not null default 'ufficiale_da_aggiornare' check (stato in ('ufficiale_da_aggiornare','in_revisione','validato','archiviato')),
 payload jsonb not null default '{}'::jsonb,
 unique (fonte_codice, fingerprint)
);
create index if not exists watchdog_normativo_eventi_stato_idx on public.watchdog_normativo_eventi(stato,rilevato_il desc);
alter table public.watchdog_normativo_eventi enable row level security;
revoke all on public.watchdog_normativo_eventi from anon, authenticated;
grant select,insert,update on public.watchdog_normativo_eventi to service_role;
comment on table public.watchdog_normativo_eventi is 'Eventi normativi e tariffari rilevati dal watchdog; nessuna modifica automatica ai regimi vigenti.';
