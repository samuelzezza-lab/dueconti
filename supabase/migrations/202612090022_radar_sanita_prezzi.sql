-- Radar Sanità: estensione del modello prezzi e dati dimostrativi.
-- Non elimina tabelle o dati preesistenti: rende esplicita la natura di ogni prezzo.
alter table public.prezzi_privati
  add column if not exists prezzo_tipo text not null default 'fisso',
  add column if not exists modalita text not null default 'in_presenza',
  add column if not exists include_altre_prestazioni boolean not null default false,
  add column if not exists nota_pacchetto text,
  add column if not exists gratuita_promo boolean not null default false,
  add column if not exists dipende_da_assicurazione boolean not null default false,
  add column if not exists stato_dato text not null default 'ufficiale';

alter table public.prezzi_privati
  drop constraint if exists prezzi_privati_fonte_check,
  drop constraint if exists prezzi_privati_prezzo_tipo_check,
  drop constraint if exists prezzi_privati_modalita_check,
  drop constraint if exists prezzi_privati_stato_dato_check;

alter table public.prezzi_privati
  add constraint prezzi_privati_fonte_check
    check (fonte in ('listino_struttura','accordo','utente')),
  add constraint prezzi_privati_prezzo_tipo_check
    check (prezzo_tipo in ('fisso','da')),
  add constraint prezzi_privati_modalita_check
    check (modalita in ('in_presenza','online','domicilio')),
  add constraint prezzi_privati_stato_dato_check
    check (stato_dato in ('ufficiale','demo'));

-- I prezzi devono sempre appartenere a una struttura e avere una fonte consultabile.
-- Il vincolo si applica senza perdita di dati: la tabella attualmente non contiene righe.
alter table public.prezzi_privati
  alter column struttura_id set not null,
  alter column fonte_url set not null;

create index if not exists prezzi_privati_confronto_idx
  on public.prezzi_privati(prestazione_id, struttura_id, modalita, prezzo_tipo, stato_dato, data_rilevazione desc)
  where approvato = true;

-- I dati DEMO sono visibili solo se esplicitamente marcati e non possono essere confusi
-- con listini ufficiali. Il link è un segnaposto documentale, non una fonte reale.
drop policy if exists "read approved prices only" on public.prezzi_privati;
create policy "read approved official or demo prices"
  on public.prezzi_privati for select to anon
  using (approvato = true and stato_dato in ('ufficiale','demo'));

-- La mediana pubblica considera esclusivamente prezzi fissi, non promozionali,
-- senza pacchetti aggiuntivi, con modalità uniforme e dati approvati.
create or replace view public.prezzi_privati_confrontabili
with (security_invoker = true) as
select
  pp.id, pp.prestazione_id, pp.struttura_id, pp.prezzo_euro,
  pp.prezzo_tipo, pp.modalita, pp.include_altre_prestazioni,
  pp.gratuita_promo, pp.dipende_da_assicurazione,
  pp.data_rilevazione, pp.fonte, pp.fonte_url, pp.verificato,
  pp.stato_dato, s.nome as struttura_nome, s.comune, s.regione, s.sponsor
from public.prezzi_privati pp
join public.strutture s on s.id = pp.struttura_id
where pp.approvato = true
  and pp.prezzo_tipo = 'fisso'
  and pp.include_altre_prestazioni = false
  and pp.gratuita_promo = false;

grant select on public.prezzi_privati_confrontabili to anon;

-- Nessun dato personale viene raccolto: le righe prezzo sono sempre a livello di struttura.
comment on column public.prezzi_privati.stato_dato is 'ufficiale oppure demo; i dati demo non sono prezzi rilevati';
comment on column public.prezzi_privati.modalita is 'Le statistiche non mescolano presenza, online e domicilio';
comment on view public.prezzi_privati_confrontabili is 'Vista base per confronti omogenei; filtrare ulteriormente per una sola modalità e territorio.';
