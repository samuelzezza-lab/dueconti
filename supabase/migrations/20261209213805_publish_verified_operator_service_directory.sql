create or replace view public.v_operatori_servizi_pubblici
with (security_invoker = true)
as
select
  o.id as operatore_id,
  o.nome as operatore,
  o.tipo_operatore,
  o.sito_web,
  o.descrizione as descrizione_operatore,
  so.id as sede_id,
  so.nome_sede,
  so.indirizzo,
  so.comune,
  so.provincia,
  so.regione,
  so.telefono,
  so.url_prenotazione,
  sc.id as servizio_id,
  sc.nome as servizio,
  os.descrizione_offerta,
  os.condizioni_sintesi,
  os.url_dettaglio,
  cs.id as categoria_id,
  cs.codice as codice_categoria
from public.operatori_servizi os
join public.operatori o on o.id = os.operatore_id
join public.servizi_catalogo sc on sc.id = os.servizio_id
join public.categorie_servizi cs on cs.id = sc.categoria_id
join public.operatori_categorie oc on oc.operatore_id = o.id and oc.categoria_id = cs.id
left join public.sedi_operatori so on so.id = os.sede_id
where o.stato = 'attivo'
  and o.verificato
  and os.stato = 'attivo'
  and os.verificato
  and sc.attivo
  and cs.attiva
  and (os.sede_id is null or (so.verificato and so.stato = 'attiva'));

grant select on public.v_operatori_servizi_pubblici to anon, authenticated;
