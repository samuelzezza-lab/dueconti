-- Enforce checklist bounds and completion state in the database, not only the API.
-- This protects the invariant even if another trusted server path calls the RPC.
BEGIN;

CREATE OR REPLACE FUNCTION medora.save_practice_case(
  p_case_id uuid,
  p_organization_id uuid,
  p_actor_subject text,
  p_task text,
  p_profession text,
  p_checked_items jsonb,
  p_status text,
  p_document_id uuid DEFAULT NULL
)
RETURNS TABLE(
  id uuid,
  task text,
  profession text,
  checked_items jsonb,
  status text,
  document_id uuid,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  selected_role text;
  saved medora.practice_cases%ROWTYPE;
  action_name text;
  expected_item_count integer;
BEGIN
  IF p_organization_id IS NULL
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255
     OR p_task IS NULL OR p_task NOT IN (
       'practice_reimbursement_check','practice_record_audit',
       'practice_prescription_check','practice_fse_readiness','practice_studio_status'
     )
     OR p_profession IS NULL OR p_profession NOT IN ('doctor','physio','nurse')
     OR p_status IS NULL OR p_status NOT IN ('in_progress','completed')
     OR p_checked_items IS NULL OR jsonb_typeof(p_checked_items) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_checked_items) > 30 THEN
    RAISE EXCEPTION 'Dati della pratica non validi' USING ERRCODE = '22023';
  END IF;

  expected_item_count := CASE p_task
    WHEN 'practice_reimbursement_check' THEN
      CASE p_profession WHEN 'physio' THEN 7 ELSE 5 END
    WHEN 'practice_record_audit' THEN
      CASE p_profession WHEN 'physio' THEN 6 ELSE 5 END
    WHEN 'practice_prescription_check' THEN 5
    WHEN 'practice_fse_readiness' THEN
      CASE p_profession WHEN 'doctor' THEN 6 ELSE 5 END
    WHEN 'practice_studio_status' THEN 4
  END;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_checked_items) AS item(value)
    WHERE jsonb_typeof(item.value) IS DISTINCT FROM 'number'
       OR CASE
            WHEN (item.value #>> '{}') ~ '^(0|[1-9][0-9]*)$'
              THEN (item.value #>> '{}')::integer >= expected_item_count
                OR (item.value #>> '{}')::integer > 29
            ELSE true
          END
  ) THEN
    RAISE EXCEPTION 'Checklist non valida' USING ERRCODE = '22023';
  END IF;

  IF (
    SELECT count(*) <> count(DISTINCT value)
    FROM jsonb_array_elements_text(p_checked_items) AS item(value)
  ) THEN
    RAISE EXCEPTION 'La checklist contiene elementi duplicati' USING ERRCODE = '22023';
  END IF;

  IF p_status = 'completed' AND jsonb_array_length(p_checked_items) <> expected_item_count THEN
    RAISE EXCEPTION 'Una checklist incompleta non può essere completata' USING ERRCODE = '22023';
  END IF;

  SELECT membership.role INTO selected_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active';

  IF selected_role IS NULL OR selected_role NOT IN ('owner','admin','professional','assistant') THEN
    RAISE EXCEPTION 'Permesso negato per salvare la pratica' USING ERRCODE = '42501';
  END IF;

  IF p_document_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM medora.documents AS document
    WHERE document.id = p_document_id
      AND document.organization_id = p_organization_id
      AND document.scan_status = 'clean'
  ) THEN
    RAISE EXCEPTION 'Il documento collegato non è disponibile o non ha superato la scansione'
      USING ERRCODE = '22023';
  END IF;

  IF p_case_id IS NULL THEN
    INSERT INTO medora.practice_cases (
      organization_id, document_id, created_by, updated_by,
      task, profession, checked_items, status
    )
    VALUES (
      p_organization_id, p_document_id, p_actor_subject, p_actor_subject,
      p_task, p_profession, p_checked_items, p_status
    )
    RETURNING * INTO saved;
    action_name := 'practice_case_created';
  ELSE
    UPDATE medora.practice_cases AS practice
    SET document_id = p_document_id,
        updated_by = p_actor_subject,
        task = p_task,
        profession = p_profession,
        checked_items = p_checked_items,
        status = p_status,
        updated_at = clock_timestamp()
    WHERE practice.id = p_case_id
      AND practice.organization_id = p_organization_id
    RETURNING practice.* INTO saved;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pratica non trovata nello studio selezionato' USING ERRCODE = 'P0002';
    END IF;
    action_name := 'practice_case_updated';
  END IF;

  INSERT INTO medora.audit_events (
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  )
  VALUES (
    p_organization_id, p_actor_subject, action_name, 'practice_case', saved.id,
    jsonb_build_object(
      'task', saved.task,
      'profession', saved.profession,
      'status', saved.status,
      'checked_count', jsonb_array_length(saved.checked_items),
      'document_attached', saved.document_id IS NOT NULL
    )
  );

  RETURN QUERY
    SELECT saved.id, saved.task, saved.profession, saved.checked_items,
      saved.status, saved.document_id, saved.created_at, saved.updated_at;
END;
$function$;

COMMIT;
