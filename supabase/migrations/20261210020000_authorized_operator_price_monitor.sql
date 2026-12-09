-- Only operator-authorized sites with verified commercial reuse can be scanned.
create table if not exists public.radar_siti_autorizzati (
 id uuid primary key default gen_random_uuid(),
 operatore_id uuid not null references public.operatori(id) on delete cascade,
 categoria text not null check(categoria in ('sanita','dentisti','veterinari','auto','casa','energia')),
 dominio text not null,
 url_sitemap text not null,
 fonte_id uuid not null references public.fonti(id) on delete restrict,
 autorizzazione_acquisizione boolean not null default false,
 riuso_commerciale boolean not null default false,
 attivo boolean not null default false,
 intervallo_minuti integer not null default 1440 check(intervallo_minuti between 60 and 10080),
 ultimo_scan timestamptz,
 ultimo_esito text,
 ultimo_errore text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(operatore_id,dominio)
);
create table if not exists public.radar_prezzi_candidati (
 id uuid primary key default gen_random_uuid(),
 sito_id uuid not null references public.radar_siti_autorizzati(id) on delete cascade,
 operatore_id uuid not null references public.operatori(id) on delete cascade,
 categoria text not null check(categoria in ('sanita','dentisti','veterinari','auto','casa','energia')),
 pagina_url text not null,
 nome_servizio text not null,
 prezzo numeric(12,2),
 prezzo_min numeric(12,2),
 prezzo_max numeric(12,2),
 valuta text not null default 'EUR',
 disponibilita_testo text,
 rilevato_il timestamptz not null default now(),
 fingerprint text not null unique,
 dati_originali jsonb not null default '{}'::jsonb,
 stato text not null default 'da_verificare' check(stato in ('da_verificare','verificato','scartato')),
 created_at timestamptz not null default now(),
 check(prezzo is null or prezzo>=0),
 check(prezzo_min is null or prezzo_min>=0),
 check(prezzo_max is null or prezzo_max>=0),
 check(prezzo_min is null or prezzo_max is null or prezzo_max>=prezzo_min)
);
create index if not exists radar_siti_autorizzati_attivi_idx on public.radar_siti_autorizzati(attivo,ultimo_scan);
create index if not exists radar_prezzi_candidati_stato_idx on public.radar_prezzi_candidati(stato,rilevato_il desc);
alter table public.radar_siti_autorizzati enable row level security;
alter table public.radar_prezzi_candidati enable row level security;
revoke all on public.radar_siti_autorizzati,public.radar_prezzi_candidati from anon,authenticated;
grant all on public.radar_siti_autorizzati,public.radar_prezzi_candidati to service_role;
