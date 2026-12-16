create table if not exists public.richieste_adesione_operatori (
  id uuid primary key default gen_random_uuid(),
  categoria text not null check (categoria in ('sanita','dentisti','veterinari','auto','casa')),
  nome_attivita text not null check (char_length(nome_attivita) between 2 and 160),
  ragione_sociale text,
  partita_iva text,
  referente text not null check (char_length(referente) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  telefono text,
  sito_web text,
  comune text not null,
  provincia text,
  indirizzo text,
  servizi_offerti text not null check (char_length(servizi_offerti) between 10 and 3000),
  url_listino text,
  url_feed text,
  note_licenza text,
  dichiara_titolo_dati boolean not null default false,
  consente_contatto boolean not null default false,
  stato text not null default 'ricevuta' check (stato in ('ricevuta','in_verifica','approvata','rifiutata')),
  nota_interna text,
  esaminata_il timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint adesione_contatto_consenso check (consente_contatto = true),
  constraint adesione_dati_titolo check (dichiara_titolo_dati = true)
);

create index if not exists richieste_adesione_operatori_stato_created_idx
  on public.richieste_adesione_operatori (stato, created_at desc);
create index if not exists richieste_adesione_operatori_email_created_idx
  on public.richieste_adesione_operatori (lower(email), created_at desc);

alter table public.richieste_adesione_operatori enable row level security;
revoke all on table public.richieste_adesione_operatori from public, anon, authenticated;
grant select, insert, update on table public.richieste_adesione_operatori to service_role;
