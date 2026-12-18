-- Enforce the verified Supabase session and organization MFA at the database boundary.
-- Browser clients can call authenticated RPCs directly; API-route checks alone are not sufficient.
BEGIN;

CREATE OR REPLACE FUNCTION medora.current_session_is_valid(p_organization_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_session_claim text := auth.jwt() ->> 'session_id';
  v_session_id uuid;
  v_assurance text := auth.jwt() ->> 'aal';
BEGIN
  IF v_user_id IS NULL OR v_session_claim IS NULL
     OR v_session_claim !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' THEN
    RETURN false;
  END IF;

  v_session_id := v_session_claim::uuid;
  IF NOT medora.is_active_auth_session(v_user_id, v_session_id) THEN
    RETURN false;
  END IF;

  IF p_organization_id IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM medora.organizations AS organization
       WHERE organization.id = p_organization_id
         AND (organization.mfa_required = true OR organization.access_scope = 'department')
     )
     AND v_assurance IS DISTINCT FROM 'aal2' THEN
    RETURN false;
  END IF;

  RETURN true;
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$function$;

CREATE OR REPLACE FUNCTION medora.accept_team_invitation(p_token_sha256 text)
 RETURNS TABLE(organization_id uuid, display_name text, role text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_email text;
  v_email_confirmed_at timestamptz;
  v_session_id uuid;
  v_invite medora.team_invitations%ROWTYPE;
  v_name text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;

  v_session_id := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  IF NOT medora.is_active_auth_session(auth.uid(), v_session_id) THEN
    RAISE EXCEPTION 'Sessione revocata o non più attiva.' USING ERRCODE = '28000';
  END IF;

  SELECT lower(btrim(email)), email_confirmed_at
    INTO v_email, v_email_confirmed_at
  FROM auth.users WHERE id = auth.uid();
  IF v_email IS NULL OR v_email = '' OR v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Accedi con un indirizzo email verificato.' USING ERRCODE = '28000';
  END IF;
  IF p_token_sha256 IS NULL OR p_token_sha256 !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invito non valido.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_invite
  FROM medora.team_invitations
  WHERE token_sha256 = p_token_sha256
  FOR UPDATE;

  IF NOT FOUND OR v_invite.accepted_at IS NOT NULL OR v_invite.revoked_at IS NOT NULL
     OR v_invite.expires_at <= now() OR v_invite.email <> v_email THEN
    RAISE EXCEPTION 'Invito non valido, scaduto o destinato a un altro indirizzo email.' USING ERRCODE = '42501';
  END IF;
  IF NOT medora.current_session_is_valid(v_invite.organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta per questo studio.' USING ERRCODE = '28000';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM medora.memberships AS inviter_membership
    WHERE inviter_membership.organization_id = v_invite.organization_id
      AND inviter_membership.user_subject = v_invite.created_by
      AND inviter_membership.status = 'active'
      AND inviter_membership.role IN ('owner','admin')
      AND (v_invite.role <> 'admin' OR inviter_membership.role = 'owner')
  ) THEN
    RAISE EXCEPTION 'L''invito non è più autorizzato dal gestore dello studio.' USING ERRCODE = '42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM medora.memberships AS existing_membership
    WHERE existing_membership.organization_id = v_invite.organization_id
      AND existing_membership.user_subject = v_subject
  ) THEN
    RAISE EXCEPTION 'Esiste già una membership per questo account in questo studio.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO medora.memberships(organization_id, user_subject, role, status)
  VALUES (v_invite.organization_id, v_subject, v_invite.role, 'active');

  UPDATE medora.team_invitations
  SET accepted_at = now(), accepted_by = v_subject
  WHERE id = v_invite.id AND accepted_at IS NULL AND revoked_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invito già utilizzato.' USING ERRCODE = '23505';
  END IF;

  SELECT organization.display_name INTO v_name
  FROM medora.organizations AS organization
  WHERE organization.id = v_invite.organization_id;

  INSERT INTO medora.audit_events(
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  ) VALUES (
    v_invite.organization_id, v_subject, 'team_invitation_accepted',
    'team_invitation', v_invite.id,
    jsonb_build_object('role', v_invite.role)
  );

  RETURN QUERY SELECT v_invite.organization_id, v_name, v_invite.role;
END;
$function$;


CREATE OR REPLACE FUNCTION medora.assign_my_studio_sector(p_organization_id uuid, p_sector_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE v_subject text:=auth.uid()::text; v_current text; v_count integer; v_existing text;
BEGIN
  IF v_subject IS NULL OR p_organization_id IS NULL OR p_sector_id IS NULL OR p_sector_id NOT IN ('health','finance','electric','plumbing','legal','construction','automotive','real_estate','logistics','hospitality','hr','other') THEN RAISE EXCEPTION 'Richiesta non valida.' USING ERRCODE='22023'; END IF;
  IF NOT medora.current_session_is_valid(p_organization_id) THEN RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE='28000'; END IF;
  IF NOT EXISTS(SELECT 1 FROM medora.memberships WHERE organization_id=p_organization_id AND user_subject=v_subject AND role='owner' AND status='active') THEN RAISE EXCEPTION 'Solo il proprietario può assegnare il settore.' USING ERRCODE='42501'; END IF;
  SELECT sector_id INTO v_current FROM medora.organizations WHERE id=p_organization_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Spazio non trovato.' USING ERRCODE='P0002'; END IF;
  IF v_current IS NOT NULL THEN
    IF v_current<>p_sector_id THEN RAISE EXCEPTION 'Il settore dello spazio non può essere modificato.' USING ERRCODE='23514'; END IF;
    RETURN true;
  END IF;
  SELECT count(DISTINCT sector),min(sector) INTO v_count,v_existing FROM (SELECT sector FROM medora.professional_contacts WHERE organization_id=p_organization_id UNION ALL SELECT sector FROM medora.professional_jobs WHERE organization_id=p_organization_id UNION ALL SELECT sector FROM medora.professional_quotes WHERE organization_id=p_organization_id) records;
  IF v_count>1 OR (v_count=1 AND v_existing<>p_sector_id) THEN RAISE EXCEPTION 'I dati esistenti appartengono a più settori o a un settore diverso. Separare i dati prima di assegnare lo spazio.' USING ERRCODE='23514'; END IF;
  UPDATE medora.organizations SET sector_id=p_sector_id WHERE id=p_organization_id;
  INSERT INTO medora.audit_events(organization_id,actor_subject,action,resource_type,resource_id,metadata) VALUES(p_organization_id,v_subject,'organization_sector_assigned','organization',p_organization_id,jsonb_build_object('sector_id',p_sector_id));
  RETURN true;
END; $function$;


CREATE OR REPLACE FUNCTION medora.bootstrap_my_studio(p_display_name text)
 RETURNS TABLE(organization_id uuid, display_name text, role text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE v_subject text:=auth.uid()::text; v_total integer; v_active integer; v_org_id uuid;
BEGIN
  IF v_subject IS NULL THEN RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE='28000'; END IF;
  IF NOT medora.current_session_is_valid(NULL) THEN RAISE EXCEPTION 'Sessione revocata o non valida.' USING ERRCODE='28000'; END IF;
  SELECT count(*),count(*) FILTER(WHERE status='active') INTO v_total,v_active
  FROM medora.memberships WHERE user_subject=v_subject;
  IF v_total>0 THEN
    IF v_total=1 AND v_active=1 THEN
      SELECT m.organization_id INTO v_org_id FROM medora.memberships m
      WHERE m.user_subject=v_subject AND m.status='active';
      IF NOT EXISTS(SELECT 1 FROM medora.organizations WHERE id=v_org_id AND sector_id='health') THEN
        RAISE EXCEPTION 'Seleziona uno spazio associato al settore sanitario.' USING ERRCODE='23514';
      END IF;
      RETURN QUERY SELECT o.id,o.display_name,m.role FROM medora.organizations o
        JOIN medora.memberships m ON m.organization_id=o.id
        WHERE o.id=v_org_id AND m.user_subject=v_subject AND m.status='active';
      RETURN;
    END IF;
    RAISE EXCEPTION 'Questo account ha già un invito o più studi associati. Seleziona uno studio o contatta il proprietario.' USING ERRCODE='23505';
  END IF;
  RETURN QUERY SELECT created.organization_id,created.display_name,created.role
    FROM medora.bootstrap_my_workpilot_studio(p_display_name,'health') created;
END; $function$;


CREATE OR REPLACE FUNCTION medora.bootstrap_my_workpilot_studio(p_display_name text, p_sector_id text)
 RETURNS TABLE(organization_id uuid, display_name text, role text, sector_id text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE v_subject text:=auth.uid()::text; v_owned integer; v_org_id uuid; v_name text:=nullif(btrim(p_display_name),'');
BEGIN
  IF v_subject IS NULL THEN RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE='28000'; END IF;
  IF NOT medora.current_session_is_valid(NULL) THEN RAISE EXCEPTION 'Sessione revocata o non valida.' USING ERRCODE='28000'; END IF;
  IF v_name IS NULL OR char_length(v_name)<2 OR char_length(v_name)>120 THEN RAISE EXCEPTION 'Inserisci un nome dello spazio tra 2 e 120 caratteri.' USING ERRCODE='22023'; END IF;
  IF p_sector_id IS NULL OR p_sector_id NOT IN ('health','finance','electric','plumbing','legal','construction','automotive','real_estate','logistics','hospitality','hr','other') THEN RAISE EXCEPTION 'Settore non valido.' USING ERRCODE='22023'; END IF;
  SELECT count(*) INTO v_owned FROM medora.memberships AS membership WHERE membership.user_subject=v_subject AND membership.role='owner' AND membership.status='active';
  IF v_owned>=20 THEN RAISE EXCEPTION 'Hai raggiunto il numero massimo di spazi attivi.' USING ERRCODE='54000'; END IF;
  INSERT INTO medora.organizations(display_name,sector_id) VALUES(v_name,p_sector_id) RETURNING id INTO v_org_id;
  INSERT INTO medora.memberships(organization_id,user_subject,role,status) VALUES(v_org_id,v_subject,'owner','active');
  INSERT INTO medora.audit_events(organization_id,actor_subject,action,resource_type,resource_id,metadata) VALUES(v_org_id,v_subject,'studio_created','organization',v_org_id,jsonb_build_object('sector_id',p_sector_id));
  RETURN QUERY SELECT v_org_id,v_name,'owner'::text,p_sector_id;
END; $function$;


CREATE OR REPLACE FUNCTION medora.cancel_my_appointment(p_organization_id uuid, p_appointment_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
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


CREATE OR REPLACE FUNCTION medora.create_my_appointment(p_organization_id uuid, p_appointment_type text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone, p_assigned_to text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, appointment_type text, starts_at timestamp with time zone, ends_at timestamp with time zone, status text, assigned_to text, created_by text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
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


CREATE OR REPLACE FUNCTION medora.list_my_appointments(p_organization_id uuid, p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS TABLE(id uuid, appointment_type text, starts_at timestamp with time zone, ends_at timestamp with time zone, status text, assigned_to text, created_by text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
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
    ORDER BY a.starts_at, a.id;
END;
$function$;


CREATE OR REPLACE FUNCTION medora.list_my_studio_professionals(p_organization_id uuid)
 RETURNS TABLE(user_subject text, email text, role text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
DECLARE
  v_subject text := auth.uid()::text;
  v_role text;
BEGIN
  IF v_subject IS NULL THEN
    RAISE EXCEPTION 'Accesso richiesto.' USING ERRCODE = '28000';
  END IF;
  IF NOT medora.current_session_is_valid(p_organization_id) THEN
    RAISE EXCEPTION 'Sessione non valida o autenticazione a più fattori richiesta.' USING ERRCODE = '28000';
  END IF;
  SELECT m.role INTO v_role FROM medora.memberships AS m
  WHERE m.organization_id = p_organization_id
    AND m.user_subject = v_subject AND m.status = 'active';
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Studio non accessibile.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT m.user_subject, COALESCE(u.email, 'Professionista'), m.role
  FROM medora.memberships AS m
  LEFT JOIN auth.users AS u ON u.id::text = m.user_subject
  WHERE m.organization_id = p_organization_id AND m.status = 'active'
    AND m.role <> 'read_only'
    AND (v_role IN ('owner','admin','assistant') OR m.user_subject = v_subject)
  ORDER BY CASE m.role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2
    WHEN 'professional' THEN 3 WHEN 'assistant' THEN 4 ELSE 5 END,
    COALESCE(u.email, m.user_subject);
END;
$function$;


CREATE OR REPLACE FUNCTION medora.list_my_studios()
 RETURNS TABLE(organization_id uuid, display_name text, role text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
  SELECT o.id, o.display_name, m.role
  FROM medora.memberships AS m
  JOIN medora.organizations AS o ON o.id = m.organization_id
  WHERE m.user_subject = auth.uid()::text
    AND m.status = 'active'
    AND medora.current_session_is_valid(o.id)
  ORDER BY o.display_name, o.id;
$function$;


CREATE OR REPLACE FUNCTION medora.list_my_workpilot_studios()
 RETURNS TABLE(organization_id uuid, display_name text, role text, sector_id text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
AS $function$
  SELECT o.id,o.display_name,m.role,o.sector_id FROM medora.memberships m
  JOIN medora.organizations o ON o.id=m.organization_id
  WHERE m.user_subject=auth.uid()::text AND m.status='active'
    AND medora.current_session_is_valid(o.id)
  ORDER BY o.display_name,o.id;
$function$;


CREATE OR REPLACE FUNCTION medora.update_my_appointment(p_organization_id uuid, p_appointment_id uuid, p_appointment_type text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone, p_assigned_to text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, appointment_type text, starts_at timestamp with time zone, ends_at timestamp with time zone, status text, assigned_to text, created_by text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora', 'auth'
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


CREATE OR REPLACE FUNCTION medora.has_resource_department_access(target_organization uuid, target_department uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'medora'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM medora.memberships m
    JOIN medora.organizations o ON o.id = m.organization_id
    WHERE m.organization_id = target_organization
      AND m.user_subject = CASE
        WHEN auth.uid() IS NOT NULL THEN auth.uid()::text
        WHEN session_user = 'medora_app' OR current_setting('role', true) = 'medora_app'
          THEN nullif(current_setting('medora.user_subject', true), '')
        ELSE NULL
      END
      AND m.status = 'active'
      AND (
        (auth.uid() IS NOT NULL AND medora.current_session_is_valid(target_organization))
        OR (
          auth.uid() IS NULL
          AND (session_user = 'medora_app' OR current_setting('role', true) = 'medora_app')
          AND nullif(current_setting('medora.user_subject', true), '') IS NOT NULL
        )
      )
      AND (
        o.access_scope = 'organization'
        OR m.role IN ('owner','admin')
        OR (
          o.access_scope = 'department'
          AND target_department IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM medora.membership_units mu
            JOIN medora.organization_units ou
              ON ou.organization_id = mu.organization_id
             AND ou.id = mu.department_id
            WHERE mu.organization_id = target_organization
              AND mu.department_id = target_department
              AND mu.user_subject = m.user_subject
              AND ou.active = true
          )
        )
      )
  );
$function$;


REVOKE ALL ON FUNCTION medora.current_session_is_valid(uuid)
  FROM PUBLIC, anon, authenticated, medora_app, medora_qr_resolver, service_role;

COMMIT;
