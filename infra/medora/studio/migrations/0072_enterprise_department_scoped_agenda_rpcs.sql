-- Apply department isolation inside browser-callable SECURITY DEFINER agenda RPCs.
-- These functions bypass ordinary table RLS while running as their owner, so
-- they must enforce the same department boundary explicitly.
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
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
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
  IF NOT medora.current_session_is_valid(p_organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE = '28000';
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
      AND medora.has_resource_department_access(p_organization_id, a.department_id)
    ORDER BY a.starts_at, a.id;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.list_my_studio_professionals(p_organization_id uuid)
RETURNS TABLE(user_subject text, email text, role text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
  v_access_scope text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF NOT medora.current_session_is_valid(p_organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE = '28000';
  END IF;

  SELECT m.role INTO v_role
  FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject AND m.status = 'active';
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Studio non accessibile.' USING ERRCODE = '42501';
  END IF;

  SELECT o.access_scope INTO v_access_scope
  FROM medora.organizations AS o
  WHERE o.id = p_organization_id;

  RETURN QUERY
  SELECT m.user_subject, COALESCE(u.email, 'Professionista'), m.role
  FROM medora.memberships AS m
  LEFT JOIN auth.users AS u ON u.id::text = m.user_subject
  WHERE m.organization_id = p_organization_id
    AND m.status = 'active'
    AND m.role <> 'read_only'
    AND (
      v_role IN ('owner','admin')
      OR m.user_subject = v_subject
      OR (
        v_role = 'assistant'
        AND (
          v_access_scope = 'organization'
          OR EXISTS (
            SELECT 1
            FROM medora.membership_units AS viewer_unit
            JOIN medora.membership_units AS target_unit
              ON target_unit.organization_id = viewer_unit.organization_id
             AND target_unit.department_id = viewer_unit.department_id
            JOIN medora.organization_units AS unit
              ON unit.organization_id = viewer_unit.organization_id
             AND unit.id = viewer_unit.department_id
            WHERE viewer_unit.organization_id = p_organization_id
              AND viewer_unit.user_subject = v_subject
              AND target_unit.user_subject = m.user_subject
              AND unit.active = true
          )
        )
      )
    )
  ORDER BY CASE m.role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2
    WHEN 'professional' THEN 3 WHEN 'assistant' THEN 4 ELSE 5 END,
    COALESCE(u.email, m.user_subject);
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
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
  v_assignee text;
  v_access_scope text;
  v_departments uuid[];
  v_department_id uuid;
  v_appointment medora.appointments%ROWTYPE;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_appointment_type IS NULL
     OR p_appointment_type NOT IN ('Visita','Controllo','Terapia','Altro')
     OR p_starts_at IS NULL OR p_ends_at IS NULL
     OR p_starts_at < transaction_timestamp()
     OR p_ends_at <= p_starts_at OR p_ends_at > p_starts_at + interval '8 hours' THEN
    RAISE EXCEPTION 'Dati appuntamento non validi. Scegli un orario futuro e una durata non superiore a 8 ore.' USING ERRCODE = '22023';
  END IF;
  IF NOT medora.current_session_is_valid(p_organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE = '28000';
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

  SELECT o.access_scope INTO v_access_scope
  FROM medora.organizations AS o
  WHERE o.id = p_organization_id;

  IF v_access_scope = 'department' THEN
    IF v_role IN ('owner','admin') THEN
      SELECT array_agg(DISTINCT target_unit.department_id ORDER BY target_unit.department_id)
        INTO v_departments
      FROM medora.membership_units AS target_unit
      JOIN medora.organization_units AS unit
        ON unit.organization_id = target_unit.organization_id
       AND unit.id = target_unit.department_id
      WHERE target_unit.organization_id = p_organization_id
        AND target_unit.user_subject = v_assignee
        AND unit.active = true;
    ELSE
      SELECT array_agg(DISTINCT target_unit.department_id ORDER BY target_unit.department_id)
        INTO v_departments
      FROM medora.membership_units AS actor_unit
      JOIN medora.membership_units AS target_unit
        ON target_unit.organization_id = actor_unit.organization_id
       AND target_unit.department_id = actor_unit.department_id
      JOIN medora.organization_units AS unit
        ON unit.organization_id = actor_unit.organization_id
       AND unit.id = actor_unit.department_id
      WHERE actor_unit.organization_id = p_organization_id
        AND actor_unit.user_subject = v_subject
        AND target_unit.user_subject = v_assignee
        AND unit.active = true;
    END IF;

    IF coalesce(cardinality(v_departments), 0) <> 1 THEN
      RAISE EXCEPTION 'Per creare l’appuntamento, chi lo assegna e il professionista devono condividere un solo reparto attivo.' USING ERRCODE = '42501';
    END IF;
    v_department_id := v_departments[1];
    IF NOT medora.has_resource_department_access(p_organization_id, v_department_id) THEN
      RAISE EXCEPTION 'Non hai accesso al reparto selezionato.' USING ERRCODE = '42501';
    END IF;
  ELSIF v_access_scope <> 'organization' THEN
    RAISE EXCEPTION 'Configurazione dello studio non valida.' USING ERRCODE = '23514';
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
    organization_id, department_id, created_by, assigned_to,
    starts_at, ends_at, status, appointment_type
  ) VALUES (
    p_organization_id, v_department_id, v_subject, v_assignee,
    p_starts_at, p_ends_at, 'scheduled', p_appointment_type
  )
  RETURNING * INTO v_appointment;

  INSERT INTO medora.audit_events (
    organization_id, department_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, v_department_id, v_subject, 'appointment_created',
    'appointment', v_appointment.id,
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
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
  v_existing medora.appointments%ROWTYPE;
  v_assignee text;
  v_old_assignee text;
  v_appointment medora.appointments%ROWTYPE;
  v_access_scope text;
  v_departments uuid[];
  v_department_id uuid;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF p_organization_id IS NULL OR p_appointment_id IS NULL OR p_appointment_type IS NULL
     OR p_appointment_type NOT IN ('Visita','Controllo','Terapia','Altro')
     OR p_starts_at IS NULL OR p_ends_at IS NULL
     OR p_starts_at < transaction_timestamp()
     OR p_ends_at <= p_starts_at OR p_ends_at > p_starts_at + interval '8 hours' THEN
    RAISE EXCEPTION 'Dati appuntamento non validi. Scegli un orario futuro e una durata non superiore a 8 ore.' USING ERRCODE = '22023';
  END IF;
  IF NOT medora.current_session_is_valid(p_organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE = '28000';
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

  IF NOT medora.has_resource_department_access(p_organization_id, v_existing.department_id) THEN
    RAISE EXCEPTION 'Non hai accesso al reparto di questo appuntamento.' USING ERRCODE = '42501';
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

  SELECT o.access_scope INTO v_access_scope
  FROM medora.organizations AS o
  WHERE o.id = p_organization_id;
  v_department_id := v_existing.department_id;

  IF v_access_scope = 'department' THEN
    IF v_department_id IS NULL THEN
      IF v_role NOT IN ('owner','admin') THEN
        RAISE EXCEPTION 'Appuntamento senza reparto: chiedi a un amministratore di assegnarlo.' USING ERRCODE = '42501';
      END IF;
      SELECT array_agg(DISTINCT target_unit.department_id ORDER BY target_unit.department_id)
        INTO v_departments
      FROM medora.membership_units AS target_unit
      JOIN medora.organization_units AS unit
        ON unit.organization_id = target_unit.organization_id
       AND unit.id = target_unit.department_id
      WHERE target_unit.organization_id = p_organization_id
        AND target_unit.user_subject = v_assignee
        AND unit.active = true;
      IF coalesce(cardinality(v_departments), 0) <> 1 THEN
        RAISE EXCEPTION 'Il professionista deve avere un solo reparto attivo per assegnare questo appuntamento.' USING ERRCODE = '42501';
      END IF;
      v_department_id := v_departments[1];
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM medora.membership_units AS target_unit
      JOIN medora.organization_units AS unit
        ON unit.organization_id = target_unit.organization_id
       AND unit.id = target_unit.department_id
      WHERE target_unit.organization_id = p_organization_id
        AND target_unit.department_id = v_department_id
        AND target_unit.user_subject = v_assignee
        AND unit.active = true
    ) THEN
      RAISE EXCEPTION 'Il professionista selezionato non appartiene al reparto dell’appuntamento.' USING ERRCODE = '42501';
    END IF;
  ELSIF v_access_scope <> 'organization' THEN
    RAISE EXCEPTION 'Configurazione dello studio non valida.' USING ERRCODE = '23514';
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
  SET department_id = v_department_id,
      appointment_type = p_appointment_type,
      starts_at = p_starts_at,
      ends_at = p_ends_at,
      assigned_to = v_assignee,
      updated_at = transaction_timestamp()
  WHERE a.organization_id = p_organization_id AND a.id = p_appointment_id
  RETURNING a.* INTO v_appointment;

  INSERT INTO medora.audit_events (
    organization_id, department_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, v_appointment.department_id, v_subject, 'appointment_updated',
    'appointment', v_appointment.id,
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
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, medora, auth
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
  v_existing medora.appointments%ROWTYPE;
  v_updated_id uuid;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF NOT medora.current_session_is_valid(p_organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE = '28000';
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
  WHERE a.organization_id = p_organization_id
    AND a.id = p_appointment_id
    AND a.status IN ('scheduled','confirmed')
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF NOT medora.has_resource_department_access(p_organization_id, v_existing.department_id) THEN
    RAISE EXCEPTION 'Non hai accesso al reparto di questo appuntamento.' USING ERRCODE = '42501';
  END IF;
  IF v_role = 'professional'
     AND coalesce(v_existing.assigned_to, v_existing.created_by) <> v_subject THEN
    RAISE EXCEPTION 'Un professionista può annullare solo i propri appuntamenti.' USING ERRCODE = '42501';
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

  INSERT INTO medora.audit_events (
    organization_id, department_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    p_organization_id, v_existing.department_id, v_subject,
    'appointment_cancelled', 'appointment', v_updated_id, '{}'::jsonb
  );
  RETURN true;
END;
$function$;

COMMENT ON FUNCTION medora.list_my_appointments(uuid,timestamptz,timestamptz) IS
  'Lists only appointments visible to the authenticated member, including enterprise department boundaries.';
COMMENT ON FUNCTION medora.list_my_studio_professionals(uuid) IS
  'Lists roster entries permitted by role and shared department membership.';
COMMENT ON FUNCTION medora.create_my_appointment(uuid,text,timestamptz,timestamptz,text) IS
  'Creates an appointment in the unique active department shared by actor and assignee when department isolation is enabled.';
COMMENT ON FUNCTION medora.update_my_appointment(uuid,uuid,text,timestamptz,timestamptz,text) IS
  'Updates only appointments visible to the authenticated member and keeps assignees inside the appointment department.';
COMMENT ON FUNCTION medora.cancel_my_appointment(uuid,uuid) IS
  'Cancels only appointments visible to the authenticated member, including enterprise department boundaries.';

COMMIT;
