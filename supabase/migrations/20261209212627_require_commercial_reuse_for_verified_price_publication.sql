create or replace view public.v_comparatore_prezzi_verificati
with (security_invoker = true)
as
select
  o.id as operatore_id,
  o.nome as operatore,
  so.id as sede_id,
  so.nome_sede,
  so.comune,
  so.provincia,
  so.regione,
  sc.id as servizio_id,
  sc.nome as servizio,
  cs.nome as categoria,
  op.id as osservazione_prezzo_id,
  op.importo,
  op.importo_min,
  op.importo_max,
  op.valuta,
  op.tipo_prezzo,
  op.regime,
  op.rilevato_il,
  op.valido_da,
  op.valido_a,
  op.stato_verifica,
  op.fonte_id,
  op.fonte_url,
  cs.id as categoria_id,
  cs.codice as codice_categoria,
  op.unita,
  op.frequenza,
  op.include,
  op.esclude,
  op.condizioni
from public.osservazioni_prezzi op
join public.operatori_servizi os on os.id = op.operatore_servizio_id
join public.operatori o on o.id = os.operatore_id
left join public.sedi_operatori so on so.id = os.sede_id
join public.servizi_catalogo sc on sc.id = os.servizio_id
join public.categorie_servizi cs on cs.id = sc.categoria_id
join public.fonti f on f.id = op.fonte_id
where op.stato_verifica = 'verificato'
  and (op.valido_a is null or op.valido_a >= current_date)
  and op.fonte_url is not null
  and f.stato = 'verificata'
  and f.riuso_commerciale = 'consentito'
  and os.stato = 'attivo'
  and os.verificato
  and o.stato = 'attivo'
  and o.verificato
  and sc.attivo
  and (os.sede_id is null or so.verificato);

grant select on public.v_comparatore_prezzi_verificati to anon, authenticated;
