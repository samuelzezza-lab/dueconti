-- Prezzi per sede/comune e versionamento dei listini ufficiali.
alter table public.strutture add column if not exists codice_istat_comune text;
alter table public.strutture add column if not exists asl_competente text;
alter table public.strutture add column if not exists codice_struttura_ministero text;
create index if not exists strutture_comune_istat_idx on public.strutture(codice_istat_comune);

alter table public.prestazioni add column if not exists slug text;
alter table public.prestazioni add column if not exists codice_catalogo_regionale text;
alter table public.prestazioni add column if not exists codice_verificato boolean not null default false;
create unique index if not exists prestazioni_slug_unique on public.prestazioni(slug) where slug is not null;

alter table public.prezzi_privati add column if not exists listino_pubblicato_il date;
alter table public.prezzi_privati add column if not exists documento_checksum text;
alter table public.prezzi_privati add column if not exists periodo_validita_da date;
alter table public.prezzi_privati add column if not exists periodo_validita_a date;
alter table public.prezzi_privati add column if not exists comune_istat_code text;
alter table public.prezzi_privati add column if not exists tariffa_min_euro numeric(10,2);
alter table public.prezzi_privati add column if not exists tariffa_mediana_euro numeric(10,2);
alter table public.prezzi_privati add column if not exists tariffa_max_euro numeric(10,2);
alter table public.prezzi_privati add column if not exists revisione_stato text not null default 'da_verificare'
 check(revisione_stato in ('da_verificare','verificato','respinto','obsoleto'));
alter table public.prezzi_privati add constraint prezzi_privati_intervallo_check
 check(tariffa_min_euro is null or tariffa_max_euro is null or tariffa_min_euro <= tariffa_max_euro);

create table if not exists public.prestazioni_alias (
 id uuid primary key default gen_random_uuid(),
 prestazione_id uuid not null references public.prestazioni(id) on delete cascade,
 alias_normalizzato text not null unique,
 created_at timestamptz not null default now()
);
alter table public.prestazioni_alias enable row level security;
grant select on public.prestazioni_alias to anon;
create policy "read prestation aliases" on public.prestazioni_alias for select to anon using(true);

create table if not exists public.tariffari_watch (
 id uuid primary key default gen_random_uuid(),
 fonte_id uuid not null references public.fonti(id),
 struttura_id uuid references public.strutture(id),
 comune_istat_code text,
 url_documento text not null check(url_documento ~ '^https://'),
 formato text not null check(formato in ('csv','json','pdf')),
 checksum text,
 pubblicato_il date,
 verificato boolean not null default false,
 attivo boolean not null default true,
 ultimo_controllo timestamptz,
 ultimo_esito text,
 created_at timestamptz not null default now()
);
alter table public.tariffari_watch enable row level security;
revoke all on public.tariffari_watch from anon,authenticated;
