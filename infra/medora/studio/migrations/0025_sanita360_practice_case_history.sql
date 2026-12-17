-- Persist only operational checklist state, never AI output or patient text.
BEGIN;

CREATE TABLE medora.practice_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL
    REFERENCES medora.organizations(id) ON DELETE CASCADE,
  document_id uuid,
  created_by text NOT NULL CHECK (length(created_by) BETWEEN 1 AND 255),
  updated_by text NOT NULL CHECK (length(updated_by) BETWEEN 1 AND 255),
  task text NOT NULL CHECK (task IN (
    'practice_reimbursement_check',
    'practice_record_audit',
    'practice_prescription_check',
    'practice_fse_readiness',
    'practice_studio_status'
  )),
  profession text NOT NULL CHECK (profession IN ('doctor','physiotherapist','nurse')),
  checked_items jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (
      CASE
        WHEN jsonb_typeof(checked_items) = 'array' THEN jsonb_array_length(checked_items) <= 30
        ELSE false
      END
    ),
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress','completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT practice_cases_document_same_organization_fk
    FOREIGN KEY (organization_id, document_id)
    REFERENCES medora.documents(organization_id, id)
    ON DELETE CASCADE
);

COMMENT ON TABLE medora.practice_cases IS
  'Persistent administrative checklist state only. Never store patient text, medical documents or AI output here.';

CREATE INDEX practice_cases_org_updated_idx
  ON medora.practice_cases(organization_id, updated_at DESC);

CREATE INDEX practice_cases_document_idx
  ON medora.practice_cases(organization_id, document_id)
  WHERE document_id IS NOT NULL;

ALTER TABLE medora.practice_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE medora.practice_cases FORCE ROW LEVEL SECURITY;

CREATE POLICY practice_cases_member_read
  ON medora.practice_cases
  FOR SELECT
  USING (medora.is_org_member(organization_id));

CREATE POLICY practice_cases_staff_insert
  ON medora.practice_cases
  FOR INSERT
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));

CREATE POLICY practice_cases_staff_update
  ON medora.practice_cases
  FOR UPDATE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]))
  WITH CHECK (medora.has_org_role(organization_id, ARRAY['owner','admin','professional','assistant']::text[]));

CREATE POLICY practice_cases_manager_delete
  ON medora.practice_cases
  FOR DELETE
  USING (medora.has_org_role(organization_id, ARRAY['owner','admin','professional']::text[]));

GRANT SELECT, INSERT, UPDATE, DELETE ON medora.practice_cases TO service_role;
GRANT SELECT ON medora.practice_cases TO medora_app;

-- Save/update a checklist and its audit event in one transaction. No patient
-- text, AI output or free-form notes are accepted by this RPC.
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
BEGIN
  IF p_organization_id IS NULL
     OR p_actor_subject IS NULL OR length(p_actor_subject) NOT BETWEEN 1 AND 255
     OR p_task IS NULL OR p_task NOT IN (
       'practice_reimbursement_check','practice_record_audit',
       'practice_prescription_check','practice_fse_readiness','practice_studio_status'
     )
     OR p_profession IS NULL OR p_profession NOT IN ('doctor','physiotherapist','nurse')
     OR p_status IS NULL OR p_status NOT IN ('in_progress','completed')
     OR p_checked_items IS NULL OR jsonb_typeof(p_checked_items) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_checked_items) > 30 THEN
    RAISE EXCEPTION 'Dati della pratica non validi' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_checked_items) AS item(value)
    WHERE jsonb_typeof(item.value) IS DISTINCT FROM 'number'
       OR CASE
            WHEN (item.value #>> '{}') ~ '^[0-9]{1,2}$'
              THEN (item.value #>> '{}')::integer > 29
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

CREATE OR REPLACE FUNCTION medora.delete_practice_case(
  p_case_id uuid,
  p_organization_id uuid,
  p_actor_subject text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, medora
AS $function$
DECLARE
  selected_role text;
  deleted medora.practice_cases%ROWTYPE;
BEGIN
  SELECT membership.role INTO selected_role
  FROM medora.memberships AS membership
  WHERE membership.organization_id = p_organization_id
    AND membership.user_subject = p_actor_subject
    AND membership.status = 'active';

  IF selected_role IS NULL OR selected_role NOT IN ('owner','admin','professional') THEN
    RAISE EXCEPTION 'Permesso negato per eliminare la pratica' USING ERRCODE = '42501';
  END IF;

  DELETE FROM medora.practice_cases AS practice
  WHERE practice.id = p_case_id
    AND practice.organization_id = p_organization_id
  RETURNING practice.* INTO deleted;

  IF NOT FOUND THEN RETURN false; END IF;

  INSERT INTO medora.audit_events (
    organization_id, actor_subject, action, resource_type, resource_id, metadata
  )
  VALUES (
    p_organization_id, p_actor_subject, 'practice_case_deleted', 'practice_case', deleted.id,
    jsonb_build_object('task', deleted.task, 'status', deleted.status)
  );

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION medora.save_practice_case(uuid,uuid,text,text,text,jsonb,text,uuid)
  FROM PUBLIC, anon, authenticated, medora_app;
REVOKE ALL ON FUNCTION medora.delete_practice_case(uuid,uuid,text)
  FROM PUBLIC, anon, authenticated, medora_app;
GRANT EXECUTE ON FUNCTION medora.save_practice_case(uuid,uuid,text,text,text,jsonb,text,uuid)
  TO service_role;
GRANT EXECUTE ON FUNCTION medora.delete_practice_case(uuid,uuid,text)
  TO service_role;

COMMIT;
