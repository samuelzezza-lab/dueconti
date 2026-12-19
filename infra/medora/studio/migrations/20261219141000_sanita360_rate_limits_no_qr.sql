-- Remove retired patient-QR scopes from server rate limiting.
BEGIN;
DO $drop_scope_constraints$
DECLARE item record;
BEGIN
 FOR item IN
  SELECT conname FROM pg_constraint
  WHERE conrelid='medora.request_rate_limits'::regclass
    AND contype='c' AND pg_get_constraintdef(oid) ILIKE '%scope%'
 LOOP
  EXECUTE format('ALTER TABLE medora.request_rate_limits DROP CONSTRAINT %I',item.conname);
 END LOOP;
END
$drop_scope_constraints$;
ALTER TABLE medora.request_rate_limits
 ADD CONSTRAINT request_rate_limits_scope_check CHECK (scope IN (
  'professional_ai_task',
  'professional_document_upload',
  'professional_voice_transcribe',
  'professional_calendar_sync',
  'professional_calendar_connect',
  'professional_document_read'
 ));
CREATE OR REPLACE FUNCTION medora.consume_request_rate_limit(
 p_scope text,p_key_sha256 text,p_window_seconds integer,p_limit integer
)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,medora AS $function$
DECLARE v_count integer; v_now timestamptz:=statement_timestamp();
BEGIN
 IF p_scope NOT IN (
  'professional_ai_task','professional_document_upload','professional_voice_transcribe',
  'professional_calendar_sync','professional_calendar_connect','professional_document_read'
 ) OR p_key_sha256 IS NULL OR p_key_sha256 !~ '^[a-f0-9]{64}$'
 OR p_window_seconds NOT BETWEEN 1 AND 86400 OR p_limit NOT BETWEEN 1 AND 1000
 THEN RAISE EXCEPTION 'Parametri di rate limit non validi.' USING ERRCODE='22023'; END IF;
 INSERT INTO medora.request_rate_limits AS current_limit(scope,key_sha256,window_started_at,request_count,updated_at)
 VALUES(p_scope,p_key_sha256,v_now,1,v_now)
 ON CONFLICT(scope,key_sha256) DO UPDATE SET
 window_started_at=CASE WHEN current_limit.window_started_at+make_interval(secs=>p_window_seconds)<=v_now THEN v_now ELSE current_limit.window_started_at END,
 request_count=CASE WHEN current_limit.window_started_at+make_interval(secs=>p_window_seconds)<=v_now THEN 1 ELSE current_limit.request_count+1 END,
 updated_at=v_now
 RETURNING request_count INTO v_count;
 RETURN v_count<=p_limit;
END;
$function$;
REVOKE ALL ON FUNCTION medora.consume_request_rate_limit(text,text,integer,integer) FROM PUBLIC,anon,authenticated,medora_app;
GRANT EXECUTE ON FUNCTION medora.consume_request_rate_limit(text,text,integer,integer) TO service_role;
COMMIT;