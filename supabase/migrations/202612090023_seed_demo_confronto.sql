-- Dataset didattico Radar Sanità: tutte le righe sono marcate DEMO e non rappresentano rilevazioni reali.
do $$
declare
  v_fonte uuid;
  v_cardio uuid;
  v_eco uuid;
  v_struttura_a uuid;
  v_struttura_b uuid;
  v_struttura_c uuid;
  v_struttura_d uuid;\n  v_price_a uuid := gen_random_uuid(); v_price_b uuid := gen_random_uuid(); v_price_c uuid := gen_random_uuid();\n  v_price_d uuid := gen_random_uuid(); v_price_e uuid := gen_random_uuid(); v_price_f uuid := gen_random_uuid();
begin
  insert into public.fonti(ente,titolo,url,tipo_fonte,licenza,formato,periodo_riferimento,aggiornato_il,metodologia,stato)
  values ('Radar Sanità','Dataset dimostrativo inventato — NON UFFICIALE','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','demo','Dati sintetici dimostrativi','SQL','Esempio didattico — 9 dicembre 2026','2026-12-09','Valori sintetici creati esclusivamente per testare l’interfaccia; non sono rilevazioni, tariffe o listini reali.','da_verificare')
  returning id into v_fonte;

  select id into v_cardio from public.prestazioni where slug='cardiologia-prima-visita-ecg' limit 1;
  if v_cardio is null then
    insert into public.prestazioni(codice_nomenclatore,nome,tipo,branca,fonte_url,fonte_id,slug,codice_verificato)
    values (null,'Prima visita cardiologica con ECG','visita','Cardiologia','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte,'cardiologia-prima-visita-ecg',false)
    returning id into v_cardio;
  end if;

  select id into v_eco from public.prestazioni where slug='ecografia-addome-completo' limit 1;
  if v_eco is null then
    insert into public.prestazioni(codice_nomenclatore,nome,tipo,branca,fonte_url,fonte_id,slug,codice_verificato)
    values (null,'Ecografia addome completo','esame','Diagnostica per immagini','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte,'ecografia-addome-completo',false)
    returning id into v_eco;
  end if;

  insert into public.strutture(nome,comune,regione,tipo,sponsor,fonte_id,fonte_url)
  select x.nome,'Torino','Piemonte','demo',false,v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql'
  from (values ('Struttura demo A — non reale'),('Struttura demo B — non reale'),('Struttura demo C — non reale'),('Struttura demo D — non reale')) as x(nome)
  where not exists (select 1 from public.strutture s where s.nome=x.nome and s.comune='Torino' and s.regione='Piemonte');

  select id into v_struttura_a from public.strutture where nome='Struttura demo A — non reale' and comune='Torino' limit 1;
  select id into v_struttura_b from public.strutture where nome='Struttura demo B — non reale' and comune='Torino' limit 1;
  select id into v_struttura_c from public.strutture where nome='Struttura demo C — non reale' and comune='Torino' limit 1;
  select id into v_struttura_d from public.strutture where nome='Struttura demo D — non reale' and comune='Torino' limit 1;

  insert into public.tempi_attesa(prestazione_id,regione,classe,mediana_giorni,p75_giorni,pct_rispetto_tempi,periodo,tipo_rilevazione,fonte_id,fonte_url,aggiornato_il,stato_dato,checksum)
  values
    (v_cardio,'Piemonte','U',2,3,94,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'cardio-U'),2)),
    (v_cardio,'Piemonte','B',8,12,88,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'cardio-B'),2)),
    (v_cardio,'Piemonte','D',38,57,63,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'cardio-D'),2)),
    (v_cardio,'Piemonte','P',82,115,91,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'cardio-P'),2)),
    (v_eco,'Piemonte','U',2,3,95,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'eco-U'),2)),
    (v_eco,'Piemonte','B',9,13,86,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'eco-B'),2)),
    (v_eco,'Piemonte','D',54,79,67,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'eco-D'),2)),
    (v_eco,'Piemonte','P',98,132,89,'DEMO — periodo simulato','ex_ante',v_fonte,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','2026-12-09','demo',repeat(md5('attesa-'||'eco-P'),2))
  on conflict do nothing;

  -- Il trigger storico collega le variazioni allo snapshot corrispondente.
  insert into public.watcher_snapshots(id,fonte_id,target_table,entity_key,payload,checksum,affidabilita,fonte_url,periodo_riferimento)
  values
    (v_price_a,v_fonte,'prezzi_privati',v_cardio::text||':'||v_struttura_a::text,jsonb_build_object('prezzo_euro',85,'stato_dato','demo'),repeat(md5('prezzo-cardio-a'),2),'stimata','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','DEMO'),
    (v_price_b,v_fonte,'prezzi_privati',v_cardio::text||':'||v_struttura_b::text,jsonb_build_object('prezzo_euro',120,'stato_dato','demo'),repeat(md5('prezzo-cardio-b'),2),'stimata','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','DEMO'),
    (v_price_c,v_fonte,'prezzi_privati',v_cardio::text||':'||v_struttura_c::text,jsonb_build_object('prezzo_euro',160,'stato_dato','demo'),repeat(md5('prezzo-cardio-c'),2),'stimata','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','DEMO'),
    (v_price_d,v_fonte,'prezzi_privati',v_eco::text||':'||v_struttura_b::text,jsonb_build_object('prezzo_euro',70,'stato_dato','demo'),repeat(md5('prezzo-eco-b'),2),'stimata','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','DEMO'),
    (v_price_e,v_fonte,'prezzi_privati',v_eco::text||':'||v_struttura_c::text,jsonb_build_object('prezzo_euro',105,'stato_dato','demo'),repeat(md5('prezzo-eco-c'),2),'stimata','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','DEMO'),
    (v_price_f,v_fonte,'prezzi_privati',v_eco::text||':'||v_struttura_d::text,jsonb_build_object('prezzo_euro',150,'stato_dato','demo'),repeat(md5('prezzo-eco-d'),2),'stimata','https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql','DEMO');

  insert into public.prezzi_privati(id,prestazione_id,struttura_id,prezzo_euro,prezzo_tipo,modalita,include_altre_prestazioni,gratuita_promo,dipende_da_assicurazione,data_rilevazione,fonte,verificato,approvato,fonte_url,fonte_id,regime,stato_dato,checksum)
  values
    (v_price_a,v_cardio,v_struttura_a,85,'fisso','in_presenza',false,false,false,'2026-12-09','listino_struttura',false,true,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte ,'privato','demo',repeat(md5('prezzo-cardio-a'),2)),
    (v_price_b,v_cardio,v_struttura_b,120,'fisso','in_presenza',false,false,false,'2026-12-09','listino_struttura',false,true,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte ,'privato','demo',repeat(md5('prezzo-cardio-b'),2)),
    (v_price_c,v_cardio,v_struttura_c,160,'fisso','in_presenza',false,false,false,'2026-12-09','listino_struttura',false,true,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte ,'privato','demo',repeat(md5('prezzo-cardio-c'),2)),
    (v_price_d,v_eco,v_struttura_b,70,'fisso','in_presenza',false,false,false,'2026-12-09','listino_struttura',false,true,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte ,'privato','demo',repeat(md5('prezzo-eco-b'),2)),
    (v_price_e,v_eco,v_struttura_c,105,'fisso','in_presenza',false,false,false,'2026-12-09','listino_struttura',false,true,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte ,'privato','demo',repeat(md5('prezzo-eco-c'),2)),
    (v_price_f,v_eco,v_struttura_d,150,'fisso','in_presenza',false,false,false,'2026-12-09','listino_struttura',false,true,'https://github.com/samuelzezza-lab/dueconti/blob/radar-sanita-prima-fase/supabase/migrations/202612090023_seed_demo_confronto.sql',v_fonte ,'privato','demo',repeat(md5('prezzo-eco-d'),2))
  on conflict do nothing;
end $$;
