create or replace function public.radar_on_price_observation()
returns trigger language plpgsql set search_path=public,pg_temp as $$
declare v_service uuid; v_new numeric; v_old numeric; v_old_id uuid; v_valid boolean; m record; v_type text;
begin
 if new.stato_verifica<>'verificato' then return new; end if;
 v_new:=coalesce(new.importo,new.importo_min); if v_new is null then return new; end if;
 select os.servizio_id,(os.verificato and os.stato='attivo' and o.verificato and o.stato='attivo' and (s.id is null or s.verificato))
 into v_service,v_valid from public.operatori_servizi os join public.operatori o on o.id=os.operatore_id left join public.sedi_operatori s on s.id=os.sede_id where os.id=new.operatore_servizio_id;
 if v_service is null or not coalesce(v_valid,false) then return new; end if;
 select id,coalesce(importo,importo_min) into v_old_id,v_old from public.osservazioni_prezzi where operatore_servizio_id=new.operatore_servizio_id and id<>new.id and stato_verifica='verificato' and tipo_prezzo=new.tipo_prezzo and coalesce(regime,'')=coalesce(new.regime,'') and coalesce(importo,importo_min) is not null order by rilevato_il desc,created_at desc limit 1;
 for m in select * from public.radar_monitoraggi where servizio_id=v_service and attivo and (pausa_fino_a is null or pausa_fino_a<=now())
  and (comune is null or exists(select 1 from public.operatori_servizi os2 join public.sedi_operatori s2 on s2.id=os2.sede_id where os2.id=new.operatore_servizio_id and lower(s2.comune)=lower(radar_monitoraggi.comune)))
  and (regime is null or regime=new.regime) and (prezzo_massimo is null or v_new<=prezzo_massimo) and (v_old is null or v_new<v_old)
  and (v_old is not null or prezzo_massimo is not null)
 loop
  v_type:=case when m.prezzo_massimo is not null and (v_old is null or v_old>m.prezzo_massimo) then 'prezzo_sotto_soglia' else 'prezzo_ribassato' end;
  if v_old is null or v_new<=v_old*(1-m.ribasso_minimo_percent/100.0) then
   perform public.radar_emit_event(m.id,v_type,case when v_type='prezzo_sotto_soglia' then 'Prezzo sotto la tua soglia' else 'Il prezzo è diminuito' end,case when v_type='prezzo_sotto_soglia' then 'Un prezzo verificato è sceso sotto il limite che hai impostato.' else 'È stato rilevato un prezzo verificato inferiore al precedente.' end,case when v_old is null then null else jsonb_build_object('importo',v_old,'osservazione_id',v_old_id) end,jsonb_build_object('importo',v_new,'valuta',new.valuta,'rilevato_il',new.rilevato_il,'fonte_url',new.fonte_url),'prezzo:'||new.id::text,new.id,null,null);
  end if;
 end loop;
 return new;
end; $$;
