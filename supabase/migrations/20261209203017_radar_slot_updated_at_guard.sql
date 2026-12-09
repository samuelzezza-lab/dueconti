create or replace function public.radar_touch_slot_updated_at()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists trg_radar_slot_touch_updated_at on public.radar_slot;
create trigger trg_radar_slot_touch_updated_at before update on public.radar_slot for each row execute function public.radar_touch_slot_updated_at();
revoke all on function public.radar_touch_slot_updated_at() from public,anon,authenticated;
