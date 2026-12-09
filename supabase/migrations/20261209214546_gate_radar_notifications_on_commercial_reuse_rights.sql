create or replace function public.radar_on_price_observation()
returns trigger language plpgsql set search_path=public,pg_temp as $$
declare
  v_servizio_id uuid; v_new_price numeric; v_old_price numeric; v_old_id uuid;
  v_valid boolean; m record; v_tipo text;
begin
  if new.stato_verifica <> 'verificato' then return new; end if;
  if new.fonte_id is null or not exists (select 1 from public.fonti f where f.id=new.fonte_id and f.stato='verificata' and f.riuso_commerciale='consentito') then return new; end if;
  v_new_price := coalesce(new.importo, new.importo_min);
  if v_new_price is null then return new; end if;
  select os.servizio_id,
         (os.verificato and os.stato='attivo'
          and os.fonte_id is not null and exists(select 1 from public.fonti fs where fs.id=os.fonte_id and fs.stato='verificata' and fs.riuso_commerciale='consentito')
          and o.verificato and o.stato='attivo'
          and o.fonte_id is not null and exists(select 1 from public.fonti fo where fo.id=o.fonte_id and fo.stato='verificata' and fo.riuso_commerciale='consentito')
          and (s.id is null or (s.verificato and s.stato='attiva' and s.fonte_id is not null and exists(select 1 from public.fonti fso where fso.id=s.fonte_id and fso.stato='verificata' and fso.riuso_commerciale='consentito'))))
    into v_servizio_id, v_valid
  from public.operatori_servizi os join public.operatori o on o.id=os.operatore_id
  left join public.sedi_operatori s on s.id=os.sede_id where os.id=new.operatore_servizio_id;
  if v_servizio_id is null or not coalesce(v_valid,false) then return new; end if;
  select id,coalesce(importo,importo_min) into v_old_id,v_old_price
  from public.osservazioni_prezzi
  where operatore_servizio_id=new.operatore_servizio_id and id<>new.id and stato_verifica='verificato'
    and tipo_prezzo=new.tipo_prezzo and coalesce(regime,'')=coalesce(new.regime,'')
    and coalesce(importo,importo_min) is not null
  order by rilevato_il desc,created_at desc limit 1;
  for m in select * from public.radar_monitoraggi where servizio_id=v_servizio_id and attivo
    and (pausa_fino_a is null or pausa_fino_a<=now())
    and (comune is null or exists(select 1 from public.operatori_servizi os2 join public.sedi_operatori s2 on s2.id=os2.sede_id where os2.id=new.operatore_servizio_id and lower(s2.comune)=lower(radar_monitoraggi.comune)))
    and (regime is null or regime=new.regime) and (prezzo_massimo is null or v_new_price<=prezzo_massimo)
    and (v_old_price is null or v_new_price<v_old_price) and (v_old_price is not null or prezzo_massimo is not null)
  loop
    v_tipo:=case when m.prezzo_massimo is not null and (v_old_price is null or v_old_price>m.prezzo_massimo) then 'prezzo_sotto_soglia' else 'prezzo_ribassato' end;
    if v_old_price is null or v_new_price<=v_old_price*(1-m.ribasso_minimo_percent/100.0) then
      perform public.radar_emit_event(m.id,v_tipo,case when v_tipo='prezzo_sotto_soglia' then 'Prezzo sotto la tua soglia' else 'Il prezzo è diminuito' end,
        case when v_tipo='prezzo_sotto_soglia' then 'Un prezzo verificato è sceso sotto il limite che hai impostato.' else 'È stato rilevato un prezzo verificato inferiore al precedente.' end,
        case when v_old_price is null then null else jsonb_build_object('importo',v_old_price,'osservazione_id',v_old_id) end,
        jsonb_build_object('importo',v_new_price,'valuta',new.valuta,'rilevato_il',new.rilevato_il,'fonte_url',new.fonte_url),
        'prezzo:'||new.id::text,new.id,null,null);
    end if;
  end loop;
  return new;
end; $$;

create or replace function public.radar_on_availability_observation()
returns trigger language plpgsql set search_path=public,pg_temp as $$
declare v_servizio_id uuid; v_previous_date timestamptz; v_valid boolean; m record;
begin
  if new.stato_verifica<>'verificato' or new.data_disponibilita is null or new.tipo not in ('disponibilita_reale','slot_dichiarati') then return new; end if;
  if new.fonte_id is null or not exists (select 1 from public.fonti f where f.id=new.fonte_id and f.stato='verificata' and f.riuso_commerciale='consentito') then return new; end if;
  select os.servizio_id,
         (os.verificato and os.stato='attivo'
          and os.fonte_id is not null and exists(select 1 from public.fonti fs where fs.id=os.fonte_id and fs.stato='verificata' and fs.riuso_commerciale='consentito')
          and o.verificato and o.stato='attivo'
          and o.fonte_id is not null and exists(select 1 from public.fonti fo where fo.id=o.fonte_id and fo.stato='verificata' and fo.riuso_commerciale='consentito')
          and (s.id is null or (s.verificato and s.stato='attiva' and s.fonte_id is not null and exists(select 1 from public.fonti fso where fso.id=s.fonte_id and fso.stato='verificata' and fso.riuso_commerciale='consentito'))))
    into v_servizio_id,v_valid
  from public.operatori_servizi os join public.operatori o on o.id=os.operatore_id
  left join public.sedi_operatori s on s.id=os.sede_id where os.id=new.operatore_servizio_id;
  if v_servizio_id is null or not coalesce(v_valid,false) then return new; end if;
  select min(data_disponibilita) into v_previous_date from public.osservazioni_disponibilita
  where operatore_servizio_id=new.operatore_servizio_id and id<>new.id and stato_verifica='verificato'
    and tipo in ('disponibilita_reale','slot_dichiarati') and rilevato_il>now()-interval '30 days';
  for m in select * from public.radar_monitoraggi where servizio_id=v_servizio_id and attivo
    and (pausa_fino_a is null or pausa_fino_a<=now()) and (data_limite is null or new.data_disponibilita::date<=data_limite)
  loop
    if v_previous_date is null or new.data_disponibilita<v_previous_date then
      perform public.radar_emit_event(m.id,case when v_previous_date is null then 'nuova_disponibilita' else 'slot_anticipato' end,
        case when v_previous_date is null then 'Nuova disponibilità rilevata' else 'È disponibile un appuntamento prima' end,
        case when v_previous_date is null then 'È stata pubblicata una disponibilità verificata.' else 'La prima disponibilità rilevata è stata anticipata.' end,
        case when v_previous_date is null then null else jsonb_build_object('data',v_previous_date) end,
        jsonb_build_object('data',new.data_disponibilita,'rilevato_il',new.rilevato_il,'fonte_url',new.fonte_url),
        'disponibilita:'||new.id::text,null,new.id,null);
    end if;
  end loop;
  return new;
end; $$;

create or replace function public.radar_on_slot_change()
returns trigger language plpgsql set search_path=public,pg_temp as $$
declare v_servizio_id uuid; v_valid boolean; m record;
begin
  if new.stato<>'disponibile' or (tg_op='UPDATE' and old.stato='disponibile') then return new; end if;
  if new.fonte_id is null or not exists (select 1 from public.fonti f where f.id=new.fonte_id and f.stato='verificata' and f.riuso_commerciale='consentito') then return new; end if;
  select os.servizio_id,
         (os.verificato and os.stato='attivo'
          and os.fonte_id is not null and exists(select 1 from public.fonti fs where fs.id=os.fonte_id and fs.stato='verificata' and fs.riuso_commerciale='consentito')
          and o.verificato and o.stato='attivo'
          and o.fonte_id is not null and exists(select 1 from public.fonti fo where fo.id=o.fonte_id and fo.stato='verificata' and fo.riuso_commerciale='consentito')
          and (s.id is null or (s.verificato and s.stato='attiva' and s.fonte_id is not null and exists(select 1 from public.fonti fso where fso.id=s.fonte_id and fso.stato='verificata' and fso.riuso_commerciale='consentito'))))
    into v_servizio_id,v_valid
  from public.operatori_servizi os join public.operatori o on o.id=os.operatore_id
  left join public.sedi_operatori s on s.id=os.sede_id where os.id=new.operatore_servizio_id;
  if v_servizio_id is null or not coalesce(v_valid,false) then return new; end if;
  for m in select * from public.radar_monitoraggi where servizio_id=v_servizio_id and attivo
    and (data_limite is null or new.inizio_il::date<=data_limite) and (pausa_fino_a is null or pausa_fino_a<=now())
  loop
    perform public.radar_emit_event(m.id,'slot_liberato','Nuovo appuntamento disponibile',
      'È stato rilevato uno slot disponibile; verifica la prenotazione presso la struttura.',
      null,jsonb_build_object('inizio_il',new.inizio_il,'fine_il',new.fine_il,'fonte_url',new.fonte_url),
      'slot:'||new.id::text||':'||new.updated_at::text,null,null,new.id);
  end loop;
  return new;
end; $$;

revoke all on function public.radar_on_price_observation() from public,anon,authenticated;
revoke all on function public.radar_on_availability_observation() from public,anon,authenticated;
revoke all on function public.radar_on_slot_change() from public,anon,authenticated;
