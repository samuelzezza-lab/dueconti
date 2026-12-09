create or replace function public.moderate_price_report(p_report_id uuid,p_action text)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
 v_report public.segnalazioni_prezzi%rowtype;
 v_city_code text;
 v_price_id uuid;
begin
 if p_action not in ('approva','scarta') then raise exception 'Azione non valida'; end if;
 select * into v_report from public.segnalazioni_prezzi where id=p_report_id and stato='in_attesa' for update;
 if not found then raise exception 'Segnalazione già gestita o non trovata'; end if;
 if p_action='scarta' then
  update public.segnalazioni_prezzi set stato='rifiutata' where id=p_report_id;
  return jsonb_build_object('stato','rifiutata','prezzo_id',null);
 end if;
 if v_report.prestazione_id is null or v_report.struttura_id is null or v_report.prezzo_euro is null or v_report.prezzo_euro<=0 then
  raise exception 'Segnalazione incompleta: servono prestazione, struttura e prezzo maggiore di zero';
 end if;
 select codice_istat_comune into v_city_code from public.strutture where id=v_report.struttura_id;
 insert into public.prezzi_privati(prestazione_id,struttura_id,comune_istat_code,prezzo_euro,data_rilevazione,fonte,verificato,approvato,note)
 values(v_report.prestazione_id,v_report.struttura_id,v_city_code,v_report.prezzo_euro,v_report.data_rilevazione,'utente',true,true,coalesce(v_report.descrizione,'Segnalazione utente approvata dalla moderazione'))
 returning id into v_price_id;
 update public.segnalazioni_prezzi set stato='approvata' where id=p_report_id;
 return jsonb_build_object('stato','approvata','prezzo_id',v_price_id);
end;
$$;
revoke all on function public.moderate_price_report(uuid,text) from public,anon,authenticated;
grant execute on function public.moderate_price_report(uuid,text) to service_role;
