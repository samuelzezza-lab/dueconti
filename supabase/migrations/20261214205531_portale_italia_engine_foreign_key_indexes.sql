create index if not exists pi_engine_events_observation_id_idx
  on public.pi_engine_events (observation_id);

create index if not exists pi_engine_push_deliveries_subscription_id_idx
  on public.pi_engine_push_deliveries (subscription_id);

create index if not exists pi_engine_runs_monitor_id_idx
  on public.pi_engine_runs (monitor_id);

create index if not exists pi_engine_runs_source_id_idx
  on public.pi_engine_runs (source_id);
