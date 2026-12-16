-- Permit parallel appointments for different professionals while
-- preventing overlap for the same responsible user, including concurrent writes.
BEGIN;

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
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_subject AND m.status = 'active'
      AND m.role IN ('owner','admin','professional','assistant')
  ) THEN
    RAISE EXCEPTION 'Non hai i permessi per modificare l’agenda di questo studio.' USING ERRCODE = '42501';
  END IF;

  v_assignee := coalesce(nullif(btrim(p_assigned_to), ''), v_subject);
  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS m
    WHERE m.organization_id = p_organization_id
      AND m.user_subject = v_assignee AND m.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Il collaboratore selezionato non appartiene a questo studio.' USING ERRCODE = '22023';
  END IF;

  -- Serialize writes per studio and responsible professional. Two different
  -- professionals may have parallel appointments; one professional cannot.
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

COMMIT;
