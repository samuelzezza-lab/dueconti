-- Materializza gli snapshot nelle tabelle pubbliche, mantenendo versioni precedenti.
alter table public.prestazioni add column if not exists fonte_id uuid references public.fonti(id);
alter table public.prestazioni add column if not exists checksum text;
alter table public.prestazioni add column if not exists validita_da timestamptz not null default now();
alter table public.prestazioni add column if not exists validita_a timestamptz;
alter table public.watcher_snapshots drop constraint if exists watcher_snapshots_target_table_check;
alter table public.watcher_snapshots add constraint watcher_snapshots_target_table_check check(target_table in('prestazioni','tempi_attesa','tariffe_ssn','prezzi_privati','indicatori','strutture','diritti','conti_bancari'));
alter table public.watcher_snapshots add column if not exists projection_id uuid;
alter table public.tempi_attesa add column if not exists checksum text;
alter table public.tempi_attesa add column if not exists validita_da timestamptz not null default now();
alter table public.tempi_attesa add column if not exists validita_a timestamptz;
alter table public.tariffe_ssn add column if not exists checksum text;
alter table public.tariffe_ssn add column if not exists validita_da timestamptz not null default now();
alter table public.tariffe_ssn add column if not exists validita_a timestamptz;
alter table public.prezzi_privati add column if not exists fonte_id uuid references public.fonti(id);
alter table public.prezzi_privati add column if not exists checksum text;
alter table public.prezzi_privati add column if not exists validita_da timestamptz not null default now();
alter table public.prezzi_privati add column if not exists validita_a timestamptz;
alter table public.indicatori add column if not exists checksum text;
alter table public.indicatori add column if not exists validita_da timestamptz not null default now();
alter table public.indicatori add column if not exists validita_a timestamptz;
alter table public.strutture add column if not exists checksum text;
alter table public.strutture add column if not exists validita_da timestamptz not null default now();
alter table public.strutture add column if not exists validita_a timestamptz;
alter table public.diritti add column if not exists fonte_id uuid references public.fonti(id);
alter table public.diritti add column if not exists checksum text;
alter table public.diritti add column if not exists validita_da timestamptz not null default now();
alter table public.diritti add column if not exists validita_a timestamptz;
alter table public.conti_bancari add column if not exists fonte_id uuid references public.fonti(id);
alter table public.conti_bancari add column if not exists checksum text;
alter table public.conti_bancari add column if not exists validita_da timestamptz not null default now();
alter table public.conti_bancari add column if not exists validita_a timestamptz;

drop policy if exists "read active prestations" on public.prestazioni;
create policy "read current active prestations" on public.prestazioni for select to anon using(attivo and validita_a is null);
drop policy if exists "read official or demo waiting data" on public.tempi_attesa;
drop policy if exists "read official estimated or demo waiting data" on public.tempi_attesa;
create policy "read current official estimated or demo waiting data" on public.tempi_attesa for select to anon using(validita_a is null and stato_dato in('ufficiale','stimato','demo'));
drop policy if exists "read tariffs" on public.tariffe_ssn;
create policy "read current tariffs" on public.tariffe_ssn for select to anon using(validita_a is null);
drop policy if exists "read structures" on public.strutture;
create policy "read current structures" on public.strutture for select to anon using(validita_a is null);
drop policy if exists "read approved prices only" on public.prezzi_privati;
create policy "read current approved prices only" on public.prezzi_privati for select to anon using(approvato and validita_a is null);
drop policy if exists "read verified rights only" on public.diritti;
create policy "read current verified rights only" on public.diritti for select to anon using(verificato and validita_a is null);
drop policy if exists "read public indicators" on public.indicatori;
create policy "read current public indicators" on public.indicatori for select to anon using(validita_a is null and affidabilita in('ufficiale','stimata','demo'));
drop policy if exists "read verified bank accounts" on public.conti_bancari;
create policy "read current verified bank accounts" on public.conti_bancari for select to anon using(verificato and validita_a is null);
alter table public.tempi_attesa drop constraint if exists tempi_attesa_rilevazione_unica;
create unique index if not exists tempi_attesa_active_unique on public.tempi_attesa(prestazione_id,regione,classe,periodo,tipo_rilevazione,fonte_url) where validita_a is null;

create or replace function public.apply_watch_snapshot(p_source_id uuid,p_records jsonb)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 source_row public.fonti%rowtype; rec jsonb; old_row public.watcher_snapshots%rowtype;
 projection uuid; target text; entity text; checksum_value text; source_url text;
 reliability text; period_value text; payload_value jsonb; field_name text;
 changed_fields integer:=0; changed_entities integer:=0; inserted_count integer:=0;
 host_source text; host_record text; had_old boolean;
begin
 if jsonb_typeof(p_records)<>'array' or jsonb_array_length(p_records)>10000 then raise exception 'Il batch deve essere un array JSON con massimo 10000 record'; end if;
 select * into source_row from public.fonti where id=p_source_id for share;
 if not found or source_row.stato<>'verificata' or coalesce(source_row.licenza,'')='' then raise exception 'Fonte non verificata o licenza/termini non registrati'; end if;
 perform pg_advisory_xact_lock(hashtext(p_source_id::text));
 host_source:=lower(split_part(regexp_replace(source_row.url,'^https?://','','i'),'/',1));
 for rec in select value from jsonb_array_elements(p_records) loop
  target:=rec->>'target_table'; entity:=rec->>'entity_key'; checksum_value:=lower(rec->>'checksum');
  source_url:=rec->>'fonte_url'; reliability:=rec->>'affidabilita'; period_value:=rec->>'periodo_riferimento'; payload_value:=rec->'payload';
  if coalesce(target,'') not in('prestazioni','tempi_attesa','tariffe_ssn','prezzi_privati','indicatori','strutture','diritti','conti_bancari')
   or coalesce(entity,'')='' or jsonb_typeof(payload_value)<>'object'
   or checksum_value !~ '^[a-f0-9]{64}$' or reliability not in('ufficiale','stimata','segnalata_utenti')
   or coalesce(period_value,'')='' or coalesce(source_url,'') !~ '^https://' then raise exception 'Record non valido o incompleto'; end if;
  host_record:=lower(split_part(regexp_replace(source_url,'^https://','','i'),'/',1));
  if host_record<>host_source and right(host_record,length('.'||host_source))<>'.'||host_source then raise exception 'fonte_url non appartiene al dominio registrato per la fonte'; end if;
  if target='tempi_attesa' and reliability='segnalata_utenti' then raise exception 'I tempi di attesa non accettano segnalazioni utente'; end if;
  if target='tempi_attesa' and (coalesce(payload_value->>'classe','') not in('U','B','D','P') or coalesce(payload_value->>'tipo_rilevazione','') not in('ex_ante','ex_post')) then raise exception 'Tempi di attesa: classe U/B/D/P e tipo ex_ante/ex_post obbligatori'; end if;
  if target='indicatori' and (lower(coalesce(payload_value->>'categoria','')) like '%nido%' or lower(coalesce(payload_value->>'categoria','')) like '%prima_infanzia%') and period_value not ilike '%anno educativo%' then raise exception 'Gli indicatori nido devono dichiarare l''anno educativo'; end if;
  if target='indicatori' and (lower(coalesce(payload_value->>'categoria','')) like '%giustizia%' or lower(coalesce(payload_value->>'categoria','')) like '%tribunal%') and lower(coalesce(payload_value->>'indicatore','')) like '%disposition time%' and (position('(pendenti / definiti) * 365' in lower(coalesce(payload_value->>'nota_metodologica','')))=0 or position('stima' in lower(coalesce(payload_value->>'nota_metodologica','')))=0 or position('non la durata media effettiva' in lower(coalesce(payload_value->>'nota_metodologica','')))=0) then raise exception 'Disposition Time: formula e nota metodologica obbligatorie'; end if;
  if target='indicatori' and (lower(coalesce(payload_value->>'categoria','')) like '%pronto%' or lower(coalesce(payload_value->>'indicatore','')) like '%pronto soccorso%') and (coalesce(payload_value->>'territorio_tipo','')<>'struttura' or coalesce(payload_value->>'ranking','false')='true') then raise exception 'Pronto soccorso: solo indicatori per struttura, senza ranking'; end if;
  if target in('prestazioni','tariffe_ssn','diritti','conti_bancari','strutture','prezzi_privati') and reliability<>'ufficiale' then raise exception 'Questa tabella richiede una fonte ufficiale verificata'; end if;
  select * into old_row from public.watcher_snapshots where fonte_id=p_source_id and target_table=target and entity_key=entity and validita_a is null for update;
  had_old:=found;
  if had_old and old_row.checksum=checksum_value then continue; end if;
  if had_old then
   for field_name in select key from (select jsonb_object_keys(old_row.payload) as key union select jsonb_object_keys(payload_value) as key) fields where old_row.payload->field_name is distinct from payload_value->field_name loop
    insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
    values(target,old_row.id,entity,field_name,old_row.payload->field_name,payload_value->field_name,p_source_id,source_url,checksum_value);
    changed_fields:=changed_fields+1;
   end loop;
   if old_row.fonte_url is distinct from source_url then
    insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
    values(target,old_row.id,entity,'fonte_url',to_jsonb(old_row.fonte_url),to_jsonb(source_url),p_source_id,source_url,checksum_value);
    changed_fields:=changed_fields+1;
   end if;
   if old_row.affidabilita is distinct from reliability then
    insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
    values(target,old_row.id,entity,'affidabilita',to_jsonb(old_row.affidabilita),to_jsonb(reliability),p_source_id,source_url,checksum_value);
    changed_fields:=changed_fields+1;
   end if;
   if old_row.periodo_riferimento is distinct from period_value then
    insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
    values(target,old_row.id,entity,'periodo_riferimento',to_jsonb(old_row.periodo_riferimento),to_jsonb(period_value),p_source_id,source_url,checksum_value);
    changed_fields:=changed_fields+1;
   end if;
   if old_row.projection_id is not null then if target='prestazioni' then update public.prestazioni set validita_a=now(),attivo=false where id=old_row.projection_id; else execute format('update public.%I set validita_a=now() where id=$1',target) using old_row.projection_id; end if; end if;
   update public.watcher_snapshots set validita_a=now() where id=old_row.id;
  end if;
  projection:=null;
  if target='prestazioni' then
   insert into public.prestazioni(codice_nomenclatore,nome,tipo,branca,attivo,fonte_id,fonte_url,checksum,validita_da)
   values(payload_value->>'codice_nomenclatore',payload_value->>'nome',payload_value->>'tipo',payload_value->>'branca',coalesce((payload_value->>'attivo')::boolean,true),p_source_id,source_url,checksum_value,now()) returning id into projection;
  elsif target='indicatori' then
   insert into public.indicatori(categoria,ente,territorio_tipo,territorio,indicatore,valore,unita,periodo_riferimento,aggiornato_il,fonte_nome,fonte_url,fonte_id,affidabilita,nota_metodologica,valore_nazionale,checksum,validita_da)
   values(payload_value->>'categoria',coalesce(payload_value->>'ente',source_row.ente),payload_value->>'territorio_tipo',payload_value->>'territorio',payload_value->>'indicatore',nullif(payload_value->>'valore','')::numeric,payload_value->>'unita',period_value,coalesce(nullif(payload_value->>'aggiornato_il','')::date,current_date),source_row.ente,source_url,p_source_id,reliability,payload_value->>'nota_metodologica',nullif(payload_value->>'valore_nazionale','')::numeric,checksum_value,now()) returning id into projection;
  elsif target='tempi_attesa' then
   insert into public.tempi_attesa(prestazione_id,regione,classe,mediana_giorni,p75_giorni,pct_rispetto_tempi,periodo,tipo_rilevazione,volume_prenotazioni,fonte_id,fonte_url,aggiornato_il,stato_dato,checksum,validita_da)
   values((payload_value->>'prestazione_id')::uuid,payload_value->>'regione',payload_value->>'classe',nullif(payload_value->>'mediana_giorni','')::numeric,nullif(payload_value->>'p75_giorni','')::numeric,nullif(payload_value->>'pct_rispetto_tempi','')::numeric,period_value,payload_value->>'tipo_rilevazione',nullif(payload_value->>'volume_prenotazioni','')::integer,p_source_id,source_url,coalesce(nullif(payload_value->>'aggiornato_il','')::date,current_date),case when reliability='ufficiale' then 'ufficiale' else 'stimato' end,checksum_value,now()) returning id into projection;
  elsif target='tariffe_ssn' then
   insert into public.tariffe_ssn(prestazione_id,regione,tariffa_euro,note,data_vigenza_da,data_vigenza_a,fonte_id,fonte_url,aggiornato_il,checksum,validita_da)
   values((payload_value->>'prestazione_id')::uuid,payload_value->>'regione',nullif(payload_value->>'tariffa_euro','')::numeric,payload_value->>'note',nullif(payload_value->>'data_vigenza_da','')::date,nullif(payload_value->>'data_vigenza_a','')::date,p_source_id,source_url,coalesce(nullif(payload_value->>'aggiornato_il','')::date,current_date),checksum_value,now()) returning id into projection;
  elsif target='prezzi_privati' then
   insert into public.prezzi_privati(prestazione_id,struttura_id,prezzo_euro,data_rilevazione,fonte,verificato,approvato,fonte_url,note,fonte_id,checksum,validita_da)
   values((payload_value->>'prestazione_id')::uuid,nullif(payload_value->>'struttura_id','')::uuid,(payload_value->>'prezzo_euro')::numeric,coalesce(nullif(payload_value->>'data_rilevazione','')::date,current_date),'struttura',true,true,source_url,payload_value->>'note',p_source_id,checksum_value,now()) returning id into projection;
  elsif target='strutture' then
   insert into public.strutture(nome,comune,provincia,regione,tipo,sponsor,fonte_id,fonte_url,aggiornato_il,checksum,validita_da)
   values(payload_value->>'nome',payload_value->>'comune',payload_value->>'provincia',payload_value->>'regione',payload_value->>'tipo',coalesce((payload_value->>'sponsor')::boolean,false),p_source_id,source_url,current_date,checksum_value,now()) returning id into projection;
  elsif target='diritti' then
   insert into public.diritti(regione,testo_markdown,fonte_url,data_vigenza_da,data_vigenza_a,aggiornato_il,verificato,fonte_id,checksum,validita_da)
   values(payload_value->>'regione',payload_value->>'testo_markdown',source_url,nullif(payload_value->>'data_vigenza_da','')::date,nullif(payload_value->>'data_vigenza_a','')::date,current_date,true,p_source_id,checksum_value,now()) returning id into projection;
  elsif target='conti_bancari' then
   insert into public.conti_bancari(banca,nome_conto,tipologia,icc_euro,profilo_utilizzo,canone_annuo,documento_url,data_documento,verificato,aggiornato_il,fonte_id,checksum,validita_da)
   values(payload_value->>'banca',payload_value->>'nome_conto',payload_value->>'tipologia',nullif(payload_value->>'icc_euro','')::numeric,payload_value->>'profilo_utilizzo',nullif(payload_value->>'canone_annuo','')::numeric,coalesce(nullif(payload_value->>'documento_url',''),source_url),nullif(payload_value->>'data_documento','')::date,true,current_date,p_source_id,checksum_value,now()) returning id into projection;
  end if;
  insert into public.watcher_snapshots(fonte_id,target_table,entity_key,payload,checksum,affidabilita,fonte_url,periodo_riferimento,projection_id)
  values(p_source_id,target,entity,payload_value,checksum_value,reliability,source_url,period_value,projection);
  inserted_count:=inserted_count+1;changed_entities:=changed_entities+1;
 end loop;
 return jsonb_build_object('inserted',inserted_count,'changes',changed_entities,'changed_fields',changed_fields);
end;
$$;
grant execute on function public.apply_watch_snapshot(uuid,jsonb) to service_role;
