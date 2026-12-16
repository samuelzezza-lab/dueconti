create or replace view public.v_radar_servizi_disponibili with (security_invoker=true) as
select sc.id,sc.nome,cs.codice as categoria,count(distinct os.id) as numero_operatori,
 count(distinct op.id) filter(where op.stato_verifica='verificato' and (op.valido_a is null or op.valido_a>now())) as numero_prezzi
from public.servizi_catalogo sc join public.categorie_servizi cs on cs.id=sc.categoria_id
join public.operatori_servizi os on os.servizio_id=sc.id and os.stato='attivo' and os.verificato
join public.operatori o on o.id=os.operatore_id and o.stato='attivo' and o.verificato
left join public.sedi_operatori s on s.id=os.sede_id left join public.osservazioni_prezzi op on op.operatore_servizio_id=os.id
where sc.attivo and (os.sede_id is null or s.verificato)
group by sc.id,sc.nome,cs.codice;
grant select on public.v_radar_servizi_disponibili to anon,authenticated;
