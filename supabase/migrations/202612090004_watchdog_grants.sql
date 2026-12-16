-- Permessi minimi per il ruolo server-side usato dal Watchdog.
grant select on public.watcher_latest to anon;
grant all on public.watcher_snapshots,public.storico_variazioni to service_role;
grant all on public.import_batch to service_role;
