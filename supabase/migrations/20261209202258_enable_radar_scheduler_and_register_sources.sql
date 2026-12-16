create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
insert into public.radar_fonti(fonte_id,tipo_connettore,abilitata)
select f.id,'manuale',false from public.fonti f where f.stato='verificata' on conflict(fonte_id) do nothing;
