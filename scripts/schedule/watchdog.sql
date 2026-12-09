-- Eseguire una sola volta nel SQL Editor del progetto Supabase dedicato.
-- Supabase Vault deve essere abilitato dal Dashboard (Database > Vault).
-- Il primo passaggio giornaliero è eseguito da Vercel Cron alle 04:00 UTC.
create extension if not exists pg_cron;
create extension if not exists pg_net;
-- Prima creare i segreti in Vault:
-- select vault.create_secret('https://TUO-PROGETTO.vercel.app', 'radar_watchdog_url');
-- select vault.create_secret('IL_TUO_CRON_SECRET', 'radar_watchdog_secret');
-- Questo job invia POST: la route /api/watchdog accetta GET e POST.
select cron.schedule('radar-watchdog-14-utc','0 14 * * *',$job$
 select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name='radar_watchdog_url') || '/api/watchdog',
  headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='radar_watchdog_secret')),
  body := jsonb_build_object('source','supabase-pg-cron')
 );
$job$);
