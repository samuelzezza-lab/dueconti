-- Tabelle base mancanti per il versionamento del Watchdog.
create table if not exists public.watcher_snapshots (
 id uuid primary key default gen_random_uuid(),
 fonte_id uuid not null references public.fonti(id),
 target_table text not null check(target_table in('tempi_attesa','tariffe_ssn','prezzi_privati','indicatori','strutture','diritti','conti_bancari')),
 entity_key text not null check(length(trim(entity_key)) between 1 and 300),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 checksum text not null check(checksum ~ '^[a-f0-9]{64}$'),
 affidabilita text not null check(affidabilita in('ufficiale','stimata','segnalata_utenti')),
 fonte_url text not null check(fonte_url ~ '^https://'),
 periodo_riferimento text not null,
 validita_da timestamptz not null default now(),
 validita_a timestamptz
);
create unique index if not exists watcher_snapshots_active_unique on public.watcher_snapshots(fonte_id,target_table,entity_key) where validita_a is null;
create index if not exists watcher_snapshots_history_idx on public.watcher_snapshots(target_table,entity_key,validita_da desc);
create table if not exists public.storico_variazioni (
 id uuid primary key default gen_random_uuid(),
 categoria text not null,
 entita_id uuid not null references public.watcher_snapshots(id),
 entity_key text not null,
 campo_modificato text not null,
 valore_precedente jsonb,
 valore_nuovo jsonb,
 fonte_id uuid not null references public.fonti(id),
 fonte_url text not null check(fonte_url ~ '^https://'),
 checksum text not null check(checksum ~ '^[a-f0-9]{64}$'),
 creato_il timestamptz not null default now()
);
create index if not exists storico_variazioni_entity_idx on public.storico_variazioni(categoria,entity_key,creato_il desc);
alter table public.watcher_snapshots enable row level security;
alter table public.storico_variazioni enable row level security;
revoke all on public.watcher_snapshots,public.storico_variazioni from anon,authenticated;
grant all on public.watcher_snapshots,public.storico_variazioni to service_role;
create or replace view public.watcher_latest as
 select id,fonte_id,target_table,entity_key,payload,checksum,affidabilita,fonte_url,periodo_riferimento,validita_da
 from public.watcher_snapshots where validita_a is null;
-- Fix: contatore cambi entità include anche il primo inserimento, per invalidare la cache.
create or replace function public.apply_watch_snapshot(p_source_id uuid,p_records jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
 source_row public.fonti%rowtype;
 rec jsonb;
 old_row public.watcher_snapshots%rowtype;
 new_id uuid;
 target text;
 entity text;
 checksum_value text;
 source_url text;
 reliability text;
 period_value text;
 payload_value jsonb;
 field_name text;
 changed_fields integer := 0;
 changed_entities integer := 0;
 inserted_count integer := 0;
 host_source text;
 host_record text;
 had_old boolean;
begin
 if jsonb_typeof(p_records) <> 'array' or jsonb_array_length(p_records) > 10000 then raise exception 'Il batch deve essere un array JSON con massimo 10000 record'; end if;
 select * into source_row from public.fonti where id=p_source_id for share;
 if not found or source_row.stato <> 'verificata' or coalesce(source_row.licenza,'') = '' then raise exception 'Fonte non verificata o licenza/termini non registrati'; end if;
 host_source := lower(split_part(regexp_replace(source_row.url,'^https?://','','i'), '/', 1));
 for rec in select value from jsonb_array_elements(p_records) loop
  target:=rec->>'target_table'; entity:=rec->>'entity_key'; checksum_value:=lower(rec->>'checksum'); source_url:=rec->>'fonte_url'; reliability:=rec->>'affidabilita'; period_value:=rec->>'periodo_riferimento'; payload_value:=rec->'payload';
  if target not in ('tempi_attesa','tariffe_ssn','prezzi_privati','indicatori','strutture','diritti','conti_bancari') or coalesce(entity,'')='' or jsonb_typeof(payload_value)<>'object' or checksum_value !~ '^[a-f0-9]{64}$' or reliability not in ('ufficiale','stimata','segnalata_utenti') or coalesce(period_value,'')='' or coalesce(source_url,'') !~ '^https://' then raise exception 'Record non valido o incompleto'; end if;
  host_record:=lower(split_part(regexp_replace(source_url,'^https://','','i'), '/', 1));
  if host_record<>host_source and right(host_record,length('.'||host_source))<>'.'||host_source then raise exception 'fonte_url non appartiene al dominio registrato per la fonte'; end if;
  select * into old_row from public.watcher_snapshots where fonte_id=p_source_id and target_table=target and entity_key=entity and validita_a is null for update;
  had_old:=found;
  if had_old and old_row.checksum=checksum_value then continue; end if;
  if had_old then
   for field_name in select key from (select jsonb_object_keys(old_row.payload) as key union select jsonb_object_keys(payload_value) as key) fields where old_row.payload->field_name is distinct from payload_value->field_name loop
    insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
    values(target,old_row.id,entity,field_name,old_row.payload->field_name,payload_value->field_name,p_source_id,source_url,checksum_value);
    changed_fields:=changed_fields+1;
   end loop;
   update public.watcher_snapshots set validita_a=now() where id=old_row.id;
  end if;
  insert into public.watcher_snapshots(fonte_id,target_table,entity_key,payload,checksum,affidabilita,fonte_url,periodo_riferimento)
  values(p_source_id,target,entity,payload_value,checksum_value,reliability,source_url,period_value) returning id into new_id;
  inserted_count:=inserted_count+1; changed_entities:=changed_entities+1;
 end loop;
 return jsonb_build_object('inserted',inserted_count,'changes',changed_entities,'changed_fields',changed_fields);
end;
$$;
