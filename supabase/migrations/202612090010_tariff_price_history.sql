-- Audit trail for every verified private/ALPI tariff row.
create or replace function public.log_tariff_price_change()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare
 k text;
 old_value jsonb;
 new_value jsonb;
begin
 if TG_OP='INSERT' then
  insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
  values('prezzi_privati',NEW.id,coalesce(NEW.prestazione_id::text,'')||':'||coalesce(NEW.struttura_id::text,''),'prezzo_euro',null,to_jsonb(NEW.prezzo_euro),NEW.fonte_id,NEW.fonte_url,coalesce(NEW.documento_checksum,NEW.checksum));
  return NEW;
 end if;
 foreach k in array array['prezzo_euro','data_rilevazione','listino_pubblicato_il','periodo_validita_da','periodo_validita_a','approvato','verificato','fonte_url','documento_checksum'] loop
  old_value:=to_jsonb(OLD)->k;new_value:=to_jsonb(NEW)->k;
  if old_value is distinct from new_value then
   insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
   values('prezzi_privati',NEW.id,coalesce(NEW.prestazione_id::text,'')||':'||coalesce(NEW.struttura_id::text,''),k,old_value,new_value,NEW.fonte_id,NEW.fonte_url,coalesce(NEW.documento_checksum,NEW.checksum));
  end if;
 end loop;
 return NEW;
end $$;
drop trigger if exists audit_tariff_prices on public.prezzi_privati;
create trigger audit_tariff_prices after insert or update on public.prezzi_privati
for each row execute function public.log_tariff_price_change();
grant execute on function public.log_tariff_price_change() to service_role;
