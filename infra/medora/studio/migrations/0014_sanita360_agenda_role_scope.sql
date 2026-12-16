-- Restrict professionals to their own appointments; assistants and
-- studio administrators can manage the full studio calendar.
BEGIN;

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
  v_role text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_from IS NULL OR p_to IS NULL
     OR p_to <= p_from OR p_to > p_from + interval '90 days' THEN
    RAISE EXCEPTION 'Intervallo agenda non valido.' USING ERRCODE = '22023';
  END IF;
  SELECT m.role INTO v_role
  FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject AND m.status = 'active';
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Studio non accessibile.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT a.id, a.appointment_type, a.starts_at, a.ends_at,
           a.status, a.assigned_to, a.created_by
    FROM medora.appointments AS a
    WHERE a.organization_id = p_organization_id
      AND a.starts_at < p_to AND a.ends_at > p_from
      AND (v_role <> 'professional' OR coalesce(a.assigned_to, a.created_by) = v_subject)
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
  v_role text;
  v_assignee text;
  v_appointment medora.appointments%ROWTYPE;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_appointment_type NOT IN ('Visita','Controllo','Terapia','Altro')
     OR p_starts_at IS NULL OR p_ends_at IS NULL
     OR p_starts_at < transaction_timestamp()
     OR p_ends_at <= p_starts_at OR p_ends_at > p_starts_at + interval '8 hours' THEN
    RAISE EXCEPTION 'Dati appuntamento non validi. Scegli un orario futuro e una durata non superiore a 8 ore.' USING ERRCODE = '22023';
  END IF;
  SELECT m.role INTO v_role
  FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject AND m.status = 'active';
  IF v_role NOT IN ('owner','admin','professional','assistant') OR v_role IS NULL THEN
    RAISE EXCEPTION 'Non hai i permessi per modificare l’agenda di questo studio.' USING ERRCODE = '42501';
  END IF;

  v_assignee := coalesce(nullif(btrim(p_assigned_to), ''), v_subject);
  IF v_role = 'professional' AND v_assignee <> v_subject THEN
    RAISE EXCEPTION 'Un professionista può gestire solo i propri appuntamenti.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_assignee AND m.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Il collaboratore selezionato non appartiene a questo studio.' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text || ':' || v_assignee, 0));
  IF EXISTS (
    SELECT 1 FROM medora.appointments AS a
    WHERE a.organization_id = p_organization_id
      AND coalesce(a.assigned_to, a.created_by) = v_assignee
      AND a.status IN ('scheduled','confirmed')
      AND a.starts_at < p_ends_at AND a.ends_at > p_starts_at
  ) THEN
    RAISE EXCEPTION 'Fascia oraria già occupata per il professionista selezionato. Scegli un altro orario.' USING ERRCODE = '23P01';
  END IF;

  INSERT INTO medora.appointments (
    organization_id, created_by, assigned_to, starts_at, ends_at, status, appointment_type
  ) VALUES (
    p_organization_id, v_subject, v_assignee, p_starts_at, p_ends_at, 'scheduled', p_appointment_type
  )
  RETURNING * INTO v_appointment;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    p_organization_id, v_subject, 'appointment_created', 'appointment', v_appointment.id,
    jsonb_build_object('appointment_type', v_appointment.appointment_type,
      'starts_at', v_appointment.starts_at, 'ends_at', v_appointment.ends_at,
      'assigned_to', v_assignee)
  );

  RETURN QUERY SELECT v_appointment.id, v_appointment.appointment_type,
    v_appointment.starts_at, v_appointment.ends_at, v_appointment.status,
    v_appointment.assigned_to, v_appointment.created_by;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.update_my_appointment(
  p_organization_id uuid,
  p_appointment_id uuid,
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
  v_role text;
  v_existing medora.appointments%ROWTYPE;
  v_assignee text;
  v_old_assignee text;
  v_appointment medora.appointments%ROWTYPE;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_appointment_id IS NULL
     OR p_appointment_type NOT IN ('Visita','Controllo','Terapia','Altro')
     OR p_starts_at IS NULL OR p_ends_at IS NULL
     OR p_starts_at < transaction_timestamp()
     OR p_ends_at <= p_starts_at OR p_ends_at > p_starts_at + interval '8 hours' THEN
    RAISE EXCEPTION 'Dati appuntamento non validi. Scegli un orario futuro e una durata non superiore a 8 ore.' USING ERRCODE = '22023';
  END IF;
  SELECT m.role INTO v_role
  FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject AND m.status = 'active';
  IF v_role NOT IN ('owner','admin','professional','assistant') OR v_role IS NULL THEN
    RAISE EXCEPTION 'Non hai i permessi per modificare l’agenda di questo studio.' USING ERRCODE = '42501';
  END IF;

  SELECT a.* INTO v_existing
  FROM medora.appointments AS a
  WHERE a.organization_id = p_organization_id AND a.id = p_appointment_id
  FOR UPDATE;
  IF NOT FOUND OR v_existing.status NOT IN ('scheduled','confirmed') THEN
    RAISE EXCEPTION 'Appuntamento non disponibile o già concluso.' USING ERRCODE = 'P0002';
  END IF;

  v_old_assignee := coalesce(v_existing.assigned_to, v_existing.created_by);
  IF v_role = 'professional' AND v_old_assignee <> v_subject THEN
    RAISE EXCEPTION 'Un professionista può modificare solo i propri appuntamenti.' USING ERRCODE = '42501';
  END IF;
  v_assignee := coalesce(nullif(btrim(p_assigned_to), ''), v_old_assignee);
  IF v_role = 'professional' AND v_assignee <> v_subject THEN
    RAISE EXCEPTION 'Un professionista può gestire solo i propri appuntamenti.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_assignee AND m.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Il collaboratore selezionato non appartiene a questo studio.' USING ERRCODE = '22023';
  END IF;

  IF v_old_assignee <= v_assignee THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text || ':' || v_old_assignee, 0));
    IF v_assignee <> v_old_assignee THEN
      PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text || ':' || v_assignee, 0));
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text || ':' || v_assignee, 0));
    PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text || ':' || v_old_assignee, 0));
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.appointments AS a
    WHERE a.organization_id = p_organization_id
      AND a.id <> p_appointment_id
      AND coalesce(a.assigned_to, a.created_by) = v_assignee
      AND a.status IN ('scheduled','confirmed')
      AND a.starts_at < p_ends_at AND a.ends_at > p_starts_at
  ) THEN
    RAISE EXCEPTION 'Fascia oraria già occupata per il professionista selezionato. Scegli un altro orario.' USING ERRCODE = '23P01';
  END IF;

  UPDATE medora.appointments AS a
  SET appointment_type = p_appointment_type,
      starts_at = p_starts_at,
      ends_at = p_ends_at,
      assigned_to = v_assignee,
      updated_at = transaction_timestamp()
  WHERE a.organization_id = p_organization_id AND a.id = p_appointment_id
  RETURNING a.* INTO v_appointment;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (
    p_organization_id, v_subject, 'appointment_updated', 'appointment', v_appointment.id,
    jsonb_build_object('appointment_type', v_appointment.appointment_type,
      'starts_at', v_appointment.starts_at, 'ends_at', v_appointment.ends_at,
      'assigned_to', v_assignee)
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
  v_role text;
  v_updated_id uuid;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  SELECT m.role INTO v_role
  FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject AND m.status = 'active';
  IF v_role NOT IN ('owner','admin','professional','assistant') OR v_role IS NULL THEN
    RAISE EXCEPTION 'Non hai i permessi per modificare l’agenda di questo studio.' USING ERRCODE = '42501';
  END IF;

  UPDATE medora.appointments AS a
  SET status = 'cancelled', updated_at = transaction_timestamp()
  WHERE a.organization_id = p_organization_id
    AND a.id = p_appointment_id
    AND a.status IN ('scheduled','confirmed')
    AND (v_role <> 'professional' OR coalesce(a.assigned_to, a.created_by) = v_subject)
  RETURNING a.id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO medora.audit_events (organization_id, actor_subject, action, resource_type, resource_id, metadata)
  VALUES (p_organization_id, v_subject, 'appointment_cancelled', 'appointment', v_updated_id, '{}'::jsonb);
  RETURN true;
END;
$function$;

COMMIT;
