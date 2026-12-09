-- Radar monitoring engine core. Additive migration: legacy data is untouched.
create table if not exists public.radar_monitoraggi (
 id uuid primary key default gen_random_uuid(), access_token_hash text not null unique,
 categoria_id uuid references public.categorie_servizi(id) on delete set null,
 servizio_id uuid not null references public.servizi_catalogo(id) on delete cascade,
 comune text, provincia text, regione text, regime text,
 prezzo_massimo numeric(12,2) check(prezzo_massimo is null or prezzo_massimo>=0),
 ribasso_minimo_percent numeric(5,2) not null default 0 check(ribasso_minimo_percent between 0 and 100),
 data_limite date, notifica_email boolean not null default false, email text,
 email_verificata boolean not null default false, notifica_in_app boolean not null default true,
 attivo boolean not null default true, pausa_fino_a timestamptz, ultimo_controllo_il timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint radar_email_required check(not notifica_email or email is not null)
);
create table if not exists public.radar_fonti (
 id uuid primary key default gen_random_uuid(), fonte_id uuid not null unique references public.fonti(id) on delete cascade,
 tipo_connettore text not null default 'manuale' check(tipo_connettore in ('manuale','api','json_feed','csv_feed')),
 configurazione jsonb not null default '{}'::jsonb,
 intervallo_minuti integer not null default 60 check(intervallo_minuti between 5 and 10080),
 abilitata boolean not null default false, ultimo_controllo_il timestamptz, prossimo_controllo_il timestamptz,
 ultimo_esito text, ultimo_errore text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.radar_controlli (
 id uuid primary key default gen_random_uuid(), radar_fonte_id uuid references public.radar_fonti(id) on delete set null,
 fonte_id uuid references public.fonti(id) on delete set null,
 stato text not null default 'in_coda' check(stato in ('in_coda','in_esecuzione','completato','fallito','saltato')),
 iniziato_il timestamptz, terminato_il timestamptz,
 elementi_letti integer not null default 0 check(elementi_letti>=0),
 elementi_nuovi integer not null default 0 check(elementi_nuovi>=0),
 errore text, dettagli jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.radar_eventi (
 id uuid primary key default gen_random_uuid(), monitoraggio_id uuid not null references public.radar_monitoraggi(id) on delete cascade,
 tipo text not null check(tipo in ('prezzo_ribassato','prezzo_sotto_soglia','nuova_disponibilita','slot_anticipato','slot_liberato','dato_aggiornato')),
 titolo text not null, messaggio text not null, valore_precedente jsonb, valore_nuovo jsonb not null default '{}'::jsonb,
 osservazione_prezzo_id uuid references public.osservazioni_prezzi(id) on delete set null,
 osservazione_disponibilita_id uuid references public.osservazioni_disponibilita(id) on delete set null,
 slot_id uuid, chiave_evento text not null, creato_il timestamptz not null default now(), letto_il timestamptz,
 unique(monitoraggio_id,chiave_evento)
);
create table if not exists public.radar_notifiche (
 id uuid primary key default gen_random_uuid(), monitoraggio_id uuid not null references public.radar_monitoraggi(id) on delete cascade,
 evento_id uuid not null references public.radar_eventi(id) on delete cascade,
 canale text not null check(canale in ('in_app','email','push')),
 stato text not null default 'in_coda' check(stato in ('in_coda','inviata','fallita','non_consegnabile')),
 tentativi integer not null default 0 check(tentativi>=0), prossimo_tentativo_il timestamptz not null default now(),
 inviata_il timestamptz, errore text, created_at timestamptz not null default now(), unique(evento_id,canale)
);
create table if not exists public.radar_slot (
 id uuid primary key default gen_random_uuid(), operatore_servizio_id uuid not null references public.operatori_servizi(id) on delete cascade,
 fonte_id uuid references public.fonti(id) on delete set null, chiave_slot_esterna text not null,
 inizio_il timestamptz not null, fine_il timestamptz,
 stato text not null default 'disponibile' check(stato in ('disponibile','prenotato','annullato','scaduto')),
 verificato_il timestamptz not null default now(), fonte_url text, dettagli jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(operatore_servizio_id,chiave_slot_esterna), check(fine_il is null or fine_il>inizio_il)
);
create index if not exists radar_monitoraggi_attivi_servizio_idx on public.radar_monitoraggi(servizio_id,created_at desc) where attivo;
create index if not exists radar_fonti_prossimo_controllo_idx on public.radar_fonti(prossimo_controllo_il) where abilitata;
create index if not exists radar_controlli_coda_idx on public.radar_controlli(stato,created_at) where stato='in_coda';
create index if not exists radar_eventi_monitoraggio_idx on public.radar_eventi(monitoraggio_id,creato_il desc);
create index if not exists radar_notifiche_coda_idx on public.radar_notifiche(stato,prossimo_tentativo_il) where stato='in_coda';
create index if not exists radar_slot_disponibili_idx on public.radar_slot(operatore_servizio_id,inizio_il) where stato='disponibile';
alter table public.radar_monitoraggi enable row level security;
alter table public.radar_fonti enable row level security;
alter table public.radar_controlli enable row level security;
alter table public.radar_eventi enable row level security;
alter table public.radar_notifiche enable row level security;
alter table public.radar_slot enable row level security;
revoke all on public.radar_monitoraggi,public.radar_fonti,public.radar_controlli,public.radar_eventi,public.radar_notifiche,public.radar_slot from anon,authenticated;
grant all on public.radar_monitoraggi,public.radar_fonti,public.radar_controlli,public.radar_eventi,public.radar_notifiche,public.radar_slot to service_role;
create or replace function public.radar_emit_event(p_monitoraggio_id uuid,p_tipo text,p_titolo text,p_messaggio text,p_precedente jsonb,p_nuovo jsonb,p_chiave text,p_prezzo_id uuid default null,p_disponibilita_id uuid default null,p_slot_id uuid default null)
returns void language plpgsql set search_path=public,pg_temp as $$
declare v_evento_id uuid;
begin
 insert into public.radar_eventi(monitoraggio_id,tipo,titolo,messaggio,valore_precedente,valore_nuovo,chiave_evento,osservazione_prezzo_id,osservazione_disponibilita_id,slot_id)
 values(p_monitoraggio_id,p_tipo,p_titolo,p_messaggio,p_precedente,coalesce(p_nuovo,'{}'::jsonb),p_chiave,p_prezzo_id,p_disponibilita_id,p_slot_id)
 on conflict(monitoraggio_id,chiave_evento) do nothing returning id into v_evento_id;
 if v_evento_id is not null then
  insert into public.radar_notifiche(monitoraggio_id,evento_id,canale) values(p_monitoraggio_id,v_evento_id,'in_app') on conflict do nothing;
  insert into public.radar_notifiche(monitoraggio_id,evento_id,canale)
  select p_monitoraggio_id,v_evento_id,'email' from public.radar_monitoraggi m where m.id=p_monitoraggio_id and m.notifica_email and m.email_verificata and m.email is not null on conflict do nothing;
 end if;
end; $;
revoke all on function public.radar_emit_event(uuid,text,text,text,jsonb,jsonb,text,uuid,uuid,uuid) from public,anon,authenticated;
