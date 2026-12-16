drop policy if exists "read approved official or demo prices" on public.prezzi_privati;
drop policy if exists "read current approved prices only" on public.prezzi_privati;

create policy "read current commercially reusable official prices"
on public.prezzi_privati
for select
to anon, authenticated
using (
  approvato = true
  and stato_dato = 'ufficiale'
  and (validita_a is null or validita_a >= now())
  and fonte_id is not null
  and exists (
    select 1
    from public.fonti f
    where f.id = prezzi_privati.fonte_id
      and f.stato = 'verificata'
      and f.riuso_commerciale = 'consentito'
  )
);

create or replace view public.prezzi_privati_confrontabili
with (security_invoker = true)
as
select
  pp.id,
  pp.prestazione_id,
  pp.struttura_id,
  pp.prezzo_euro,
  pp.prezzo_tipo,
  pp.modalita,
  pp.include_altre_prestazioni,
  pp.gratuita_promo,
  pp.dipende_da_assicurazione,
  pp.data_rilevazione,
  pp.fonte,
  pp.fonte_url,
  pp.verificato,
  pp.stato_dato,
  s.nome as struttura_nome,
  s.comune,
  s.regione,
  s.sponsor
from public.prezzi_privati pp
join public.strutture s on s.id = pp.struttura_id
join public.fonti f on f.id = pp.fonte_id
where pp.approvato = true
  and pp.stato_dato = 'ufficiale'
  and pp.prezzo_tipo = 'fisso'
  and pp.include_altre_prestazioni = false
  and pp.gratuita_promo = false
  and (pp.validita_a is null or pp.validita_a >= now())
  and f.stato = 'verificata'
  and f.riuso_commerciale = 'consentito';

grant select on public.prezzi_privati_confrontabili to anon, authenticated;
