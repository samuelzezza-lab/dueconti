-- Ensure elevated household creation/join procedures reject revoked JWT sessions.
create or replace function private.fuorisede_create_household(p_name text, p_display_name text)
returns table(household_id uuid, invite_code uuid)
language plpgsql
security definer
set search_path = ''
as $function$
declare v_uid uuid := auth.uid(); v_household_id uuid; v_invite uuid;
begin
  if v_uid is null or not private.has_active_session() then raise exception 'Sessione scaduta. Accedi nuovamente.'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(trim(coalesce(p_name,''))) > 80 then raise exception 'Nome casa non valido.'; end if;
  if length(trim(coalesce(p_display_name,''))) < 2 or length(trim(coalesce(p_display_name,''))) > 50 then raise exception 'Inserisci il tuo nome.'; end if;
  insert into public.fuorisede_profiles(user_id,display_name) values(v_uid,trim(p_display_name))
  on conflict(user_id) do update set display_name=excluded.display_name,updated_at=pg_catalog.now();
  insert into public.households(name,created_by) values(trim(p_name),v_uid) returning id,invite_code into v_household_id,v_invite;
  insert into public.household_members(household_id,user_id,role,display_name) values(v_household_id,v_uid,'owner',trim(p_display_name));
  return query select v_household_id,v_invite;
end
$function$;

create or replace function private.fuorisede_join_household(p_invite_code uuid, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare v_uid uuid := auth.uid(); v_household_id uuid; v_count integer;
begin
  if v_uid is null or not private.has_active_session() then raise exception 'Sessione scaduta. Accedi nuovamente.'; end if;
  if length(trim(coalesce(p_display_name,''))) < 2 or length(trim(coalesce(p_display_name,''))) > 50 then raise exception 'Inserisci il tuo nome.'; end if;
  select h.id into v_household_id from public.households h where h.invite_code=p_invite_code;
  if v_household_id is null then raise exception 'Codice invito non valido.'; end if;
  select count(*) into v_count from public.household_members m where m.household_id=v_household_id;
  if v_count>=12 then raise exception 'Questa casa ha raggiunto il limite di 12 persone.'; end if;
  insert into public.fuorisede_profiles(user_id,display_name) values(v_uid,trim(p_display_name))
  on conflict(user_id) do update set display_name=excluded.display_name,updated_at=pg_catalog.now();
  insert into public.household_members(household_id,user_id,role,display_name) values(v_household_id,v_uid,'member',trim(p_display_name))
  on conflict(household_id,user_id) do update set display_name=excluded.display_name;
  return v_household_id;
end
$function$;

