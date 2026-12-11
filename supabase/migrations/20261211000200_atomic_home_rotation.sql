-- Create a whole rotation in one transaction so a temporary failure cannot leave
-- a partially-created schedule. The shared-home password remains the authority.
CREATE OR REPLACE FUNCTION public.samuel_home_add_rotation(
  p_code text,
  p_password text,
  p_title text,
  p_assignee text,
  p_start date,
  p_days integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  h public.samuel_shared_homes%rowtype;
  v_members text[];
  v_start_index integer;
  v_inserted integer;
BEGIN
  SELECT * INTO h
  FROM public.samuel_shared_homes
  WHERE access_code = upper(trim(p_code));

  IF NOT FOUND OR crypt(p_password, h.password_hash) <> h.password_hash THEN
    RAISE EXCEPTION 'Accesso non valido.';
  END IF;

  IF length(trim(coalesce(p_title, ''))) < 2 THEN
    RAISE EXCEPTION 'Inserisci il nome dell attività.';
  END IF;
  IF p_days IS NULL OR p_days < 1 OR p_days > 365 OR p_start IS NULL THEN
    RAISE EXCEPTION 'La rotazione deve durare da 1 a 365 giorni.';
  END IF;

  SELECT array_agg(display_name ORDER BY created_at, id)
  INTO v_members
  FROM public.samuel_home_members
  WHERE home_id = h.id;

  IF coalesce(array_length(v_members, 1), 0) = 0 THEN
    RAISE EXCEPTION 'Aggiungi almeno una persona alla casa.';
  END IF;

  v_start_index := array_position(v_members, trim(p_assignee));
  IF v_start_index IS NULL THEN
    RAISE EXCEPTION 'La persona selezionata non appartiene a questa casa.';
  END IF;

  INSERT INTO public.samuel_home_tasks(home_id, title, assigned_to, due_date)
  SELECT
    h.id,
    trim(p_title),
    v_members[((v_start_index - 1 + day_number) % array_length(v_members, 1)) + 1],
    p_start + day_number
  FROM generate_series(0, p_days - 1) AS day_number;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN jsonb_build_object('created', v_inserted);
END
$function$;

REVOKE EXECUTE ON FUNCTION public.samuel_home_add_rotation(text, text, text, text, date, integer) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.samuel_home_add_rotation(text, text, text, text, date, integer) TO anon;
