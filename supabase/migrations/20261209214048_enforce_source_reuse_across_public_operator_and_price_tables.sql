drop policy if exists operatori_public_read on public.operatori;
create policy operatori_public_read
on public.operatori for select to anon, authenticated
using (
  verificato = true and stato = 'attivo' and fonte_id is not null
  and exists (select 1 from public.fonti f where f.id = operatori.fonte_id and f.stato = 'verificata' and f.riuso_commerciale = 'consentito')
);

drop policy if exists operatori_categorie_public_read on public.operatori_categorie;
create policy operatori_categorie_public_read
on public.operatori_categorie for select to anon, authenticated
using (
  exists (select 1 from public.operatori o where o.id = operatori_categorie.operatore_id and o.verificato = true and o.stato = 'attivo')
  and exists (select 1 from public.categorie_servizi c where c.id = operatori_categorie.categoria_id and c.attiva = true)
);

drop policy if exists operatori_servizi_public_read on public.operatori_servizi;
create policy operatori_servizi_public_read
on public.operatori_servizi for select to anon, authenticated
using (
  verificato = true and stato = 'attivo' and fonte_id is not null
  and exists (select 1 from public.fonti f where f.id = operatori_servizi.fonte_id and f.stato = 'verificata' and f.riuso_commerciale = 'consentito')
  and exists (
    select 1 from public.operatori o
    where o.id = operatori_servizi.operatore_id and o.verificato = true and o.stato = 'attivo' and o.fonte_id is not null
      and exists (select 1 from public.fonti fo where fo.id = o.fonte_id and fo.stato = 'verificata' and fo.riuso_commerciale = 'consentito')
  )
);

drop policy if exists sedi_operatori_public_read on public.sedi_operatori;
create policy sedi_operatori_public_read
on public.sedi_operatori for select to anon, authenticated
using (
  verificato = true and stato = 'attiva' and fonte_id is not null
  and exists (select 1 from public.fonti f where f.id = sedi_operatori.fonte_id and f.stato = 'verificata' and f.riuso_commerciale = 'consentito')
  and exists (select 1 from public.operatori o where o.id = sedi_operatori.operatore_id and o.verificato = true and o.stato = 'attivo')
);

drop policy if exists osservazioni_prezzi_public_read on public.osservazioni_prezzi;
create policy osservazioni_prezzi_public_read
on public.osservazioni_prezzi for select to anon, authenticated
using (
  stato_verifica = 'verificato' and (valido_a is null or valido_a >= current_date) and fonte_id is not null
  and exists (select 1 from public.fonti f where f.id = osservazioni_prezzi.fonte_id and f.stato = 'verificata' and f.riuso_commerciale = 'consentito')
  and exists (
    select 1 from public.operatori_servizi os join public.operatori o on o.id = os.operatore_id
    where os.id = osservazioni_prezzi.operatore_servizio_id and os.stato = 'attivo' and os.verificato and o.stato = 'attivo' and o.verificato
      and o.fonte_id is not null
      and exists (select 1 from public.fonti fo where fo.id = o.fonte_id and fo.stato = 'verificata' and fo.riuso_commerciale = 'consentito')
  )
);

drop policy if exists osservazioni_disponibilita_public_read on public.osservazioni_disponibilita;
create policy osservazioni_disponibilita_public_read
on public.osservazioni_disponibilita for select to anon, authenticated
using (
  stato_verifica = 'verificato' and (valido_a is null or valido_a >= now()) and fonte_id is not null
  and exists (select 1 from public.fonti f where f.id = osservazioni_disponibilita.fonte_id and f.stato = 'verificata' and f.riuso_commerciale = 'consentito')
  and exists (
    select 1 from public.operatori_servizi os join public.operatori o on o.id = os.operatore_id
    where os.id = osservazioni_disponibilita.operatore_servizio_id and os.stato = 'attivo' and os.verificato and o.stato = 'attivo' and o.verificato
      and o.fonte_id is not null
      and exists (select 1 from public.fonti fo where fo.id = o.fonte_id and fo.stato = 'verificata' and fo.riuso_commerciale = 'consentito')
  )
);

drop policy if exists servizi_catalogo_public_read on public.servizi_catalogo;
create policy servizi_catalogo_public_read
on public.servizi_catalogo for select to anon, authenticated
using (exists (select 1 from public.categorie_servizi c where c.id = servizi_catalogo.categoria_id and c.attiva = true));
