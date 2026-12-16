-- Sanità360 account bootstrap and persistent, privacy-minimised agenda.
-- All callable functions require a verified Supabase Auth JWT and enforce
-- membership/role checks internally. No patient name or clinical note is stored.
BEGIN;

ALTER TABLE medora.appointments
  ADD COLUMN IF NOT EXISTS appointment_type text NOT NULL DEFAULT 'Visita'
  CHECK (appointment_type IN ('Visita','Controllo','Terapia','Altro'));

GRANT USAGE ON SCHEMA medora TO authenticated;

CREATE OR REPLACE FUNCTION medora.list_my_studios()
RETURNS TABLE (organization_id uuid, display_name text, role text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
  SELECT o.id, o.display_name, m.role
  FROM medora.memberships AS m
  JOIN medora.organizations AS o ON o.id = m.organization_id
  WHERE m.user_subject = auth.uid()::text
    AND m.status = 'active'
  ORDER BY o.display_name, o.id;
$function$;

CREATE OR REPLACE FUNCTION medora.bootstrap_my_studio(p_display_name text)
RETURNS TABLE (organization_id uuid, display_name text, role text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_total integer;
  v_active integer;
  v_org_id uuid;
  v_name text := nullif(btrim(p_display_name), '');
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF v_name IS NULL OR char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
    RAISE EXCEPTION 'Inserisci un nome dello studio tra 2 e 120 caratteri.' USING ERRCODE = '22023';
  END IF;

  SELECT count(*), count(*) FILTER (WHERE status = 'active')
    INTO v_total, v_active
  FROM medora.memberships
  WHERE user_subject = v_subject;

  IF v_total > 0 THEN
    IF v_total = 1 AND v_active = 1 THEN
      SELECT m.organization_id INTO v_org_id
      FROM medora.memberships AS m
      WHERE m.user_subject = v_subject AND m.status = 'active';
      RETURN QUERY
        SELECT o.id, o.display_name, m.role
        FROM medora.organizations AS o
        JOIN medora.memberships AS m ON m.organization_id = o.id
        WHERE o.id = v_org_id AND m.user_subject = v_subject AND m.status = 'active';
      RETURN;
    END IF;
    RAISE EXCEPTION 'Questo account ha già un invito o più studi associati. Seleziona uno studio o contatta il proprietario.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO medora.organizations (display_name)
  VALUES (v_name)
  RETURNING id INTO v_org_id;

  INSERT INTO medora.memberships (organization_id, user_subject, role, status)
  VALUES (v_org_id, v_subject, 'owner', 'active');

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (v_org_id, v_subject, 'studio_created', 'organization', v_org_id, '{}'::jsonb);

  RETURN QUERY SELECT v_org_id, v_name, 'owner'::text;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.list_my_appointments(
  p_organization_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
RETURNS TABLE (
  id uuid,
  appointment_type text,
  starts_at timestamptz,
  ends_at timestamptz,
  status text,
  assigned_to text,
  created_by text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_from IS NULL OR p_to IS NULL
     OR p_to <= p_from OR p_to > p_from + interval '90 days' THEN
    RAISE EXCEPTION 'Intervallo agenda non valido.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_subject AND m.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Studio non accessibile.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT a.id, a.appointment_type, a.starts_at, a.ends_at,
           a.status, a.assigned_to, a.created_by
    FROM medora.appointments AS a
    WHERE a.organization_id = p_organization_id
      AND a.starts_at < p_to AND a.ends_at > p_from
    ORDER BY a.starts_at, a.id;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.create_my_appointment(
  p_organization_id uuid,
  p_appointment_type text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_assigned_to text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  appointment_type text,
  starts_at timestamptz,
  ends_at timestamptz,
  status text,
  assigned_to text,
  created_by text
)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_appointment medora.appointments%ROWTYPE;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_appointment_type NOT IN ('Visita','Controllo','Terapia','Altro')
     OR p_starts_at IS NULL OR p_ends_at IS NULL
     OR p_ends_at <= p_starts_at OR p_ends_at > p_starts_at + interval '8 hours' THEN
    RAISE EXCEPTION 'Dati appuntamento non validi.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_subject AND m.status = 'active'
      AND m.role IN ('owner','admin','professional','assistant')
  ) THEN
    RAISE EXCEPTION 'Non hai i permessi per modificare l’agenda di questo studio.' USING ERRCODE = '42501';
  END IF;
  IF p_assigned_to IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = p_assigned_to AND m.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Il collaboratore selezionato non appartiene a questo studio.' USING ERRCODE = '22023';
  END IF;

  -- Serialize writes per studio so two simultaneous requests cannot book
  -- the same time range before either transaction commits.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text, 0));
  IF EXISTS (
    SELECT 1 FROM medora.appointments AS a
    WHERE a.organization_id = p_organization_id
      AND a.status IN ('scheduled','confirmed')
      AND a.starts_at < p_ends_at AND a.ends_at > p_starts_at
  ) THEN
    RAISE EXCEPTION 'Fascia oraria già occupata. Scegli un altro orario.' USING ERRCODE = '23P01';
  END IF;

  INSERT INTO medora.appointments (
    organization_id, created_by, assigned_to, starts_at, ends_at, status, appointment_type
  ) VALUES (
    p_organization_id, v_subject, p_assigned_to, p_starts_at, p_ends_at, 'scheduled', p_appointment_type
  )
  RETURNING * INTO v_appointment;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    p_organization_id, v_subject, 'appointment_created', 'appointment', v_appointment.id,
    jsonb_build_object('appointment_type', v_appointment.appointment_type,
      'starts_at', v_appointment.starts_at, 'ends_at', v_appointment.ends_at)
  );

  RETURN QUERY SELECT v_appointment.id, v_appointment.appointment_type,
    v_appointment.starts_at, v_appointment.ends_at, v_appointment.status,
    v_appointment.assigned_to, v_appointment.created_by;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.cancel_my_appointment(
  p_organization_id uuid,
  p_appointment_id uuid
)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_updated_id uuid;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_subject AND m.status = 'active'
      AND m.role IN ('owner','admin','professional','assistant')
  ) THEN
    RAISE EXCEPTION 'Non hai i permessi per modificare l’agenda di questo studio.' USING ERRCODE = '42501';
  END IF;

  UPDATE medora.appointments AS a
  SET status = 'cancelled', updated_at = transaction_timestamp()
  WHERE a.organization_id = p_organization_id
    AND a.id = p_appointment_id
    AND a.status IN ('scheduled','confirmed')
  RETURNING a.id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (p_organization_id, v_subject, 'appointment_cancelled', 'appointment', v_updated_id, '{}'::jsonb);
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION medora.list_my_studios() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION medora.bootstrap_my_studio(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION medora.list_my_appointments(uuid,timestamptz,timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION medora.create_my_appointment(uuid,text,timestamptz,timestamptz,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION medora.cancel_my_appointment(uuid,uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION medora.list_my_studios() TO authenticated;
GRANT EXECUTE ON FUNCTION medora.bootstrap_my_studio(text) TO authenticated;
GRANT EXECUTE ON FUNCTION medora.list_my_appointments(uuid,timestamptz,timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION medora.create_my_appointment(uuid,text,timestamptz,timestamptz,text) TO authenticated;
GRANT EXECUTE ON FUNCTION medora.cancel_my_appointment(uuid,uuid) TO authenticated;

COMMIT;
