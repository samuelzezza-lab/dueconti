create or replace function public.log_tariff_document_change()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if OLD.checksum is distinct from NEW.checksum then
  insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
  values('tariffari_watch',NEW.id,NEW.url_documento,'checksum',to_jsonb(OLD.checksum),to_jsonb(NEW.checksum),NEW.fonte_id,NEW.url_documento,coalesce(NEW.checksum_nuovo,NEW.checksum));
 end if;
 if OLD.checksum_nuovo is distinct from NEW.checksum_nuovo and NEW.checksum_nuovo is not null then
  insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
  values('tariffari_watch',NEW.id,NEW.url_documento,'checksum_nuovo',to_jsonb(OLD.checksum_nuovo),to_jsonb(NEW.checksum_nuovo),NEW.fonte_id,NEW.url_documento,NEW.checksum_nuovo);
 end if;
 if OLD.revisione_stato is distinct from NEW.revisione_stato then
  insert into public.storico_variazioni(categoria,entita_id,entity_key,campo_modificato,valore_precedente,valore_nuovo,fonte_id,fonte_url,checksum)
  values('tariffari_watch',NEW.id,NEW.url_documento,'revisione_stato',to_jsonb(OLD.revisione_stato),to_jsonb(NEW.revisione_stato),NEW.fonte_id,NEW.url_documento,coalesce(NEW.checksum_nuovo,NEW.checksum));
 end if;
 return NEW;
end $$;
drop trigger if exists audit_tariff_document_changes on public.tariffari_watch;
create trigger audit_tariff_document_changes after update on public.tariffari_watch
for each row execute function public.log_tariff_document_change();
grant execute on function public.log_tariff_document_change() to service_role;
