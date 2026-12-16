-- Secure booking intake/worker primitives. Personal data is encrypted before persistence;
-- PGMQ messages contain only opaque job IDs. Consent logs are pseudonymous, not claimed anonymous.
create extension if not exists pgcrypto;

DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name='portale_booking_aes256_key') THEN
  PERFORM vault.create_secret(encode(gen_random_bytes(32),'hex'),'portale_booking_aes256_key','AES-256 encryption key for short-lived booking payloads');
 END IF;
 IF NOT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name='portale_booking_worker_secret') THEN
  PERFORM vault.create_secret(encode(gen_random_bytes(32),'hex'),'portale_booking_worker_secret','Internal authentication secret for booking queue worker');
 END IF;
END $$;

alter table public.booking_jobs drop constraint if exists booking_jobs_encrypted_payload_check;
alter table public.booking_jobs add constraint booking_jobs_encrypted_payload_check check (
 (status in ('FAILED','EXPIRED','CONFIRMED') and encrypted_payload='') or
 (status in ('QUEUED','SEARCHING_SLOT','WAITING_USER_OTP') and char_length(encrypted_payload) between 40 and 24000)
);
alter table public.booking_jobs add column if not exists queue_message_id bigint;
alter table public.booking_jobs add column if not exists receipt_expires_at timestamptz;
alter table public.booking_jobs add column if not exists payload_deleted_at timestamptz;

create or replace function public.booking_create_job(
 p_connector_key text,p_category text,p_ip text,p_policy_version text,p_mandate_text text,
 p_mandate_accepted boolean,p_health_consent boolean,p_payload jsonb
) returns jsonb
language plpgsql security definer
set search_path=pg_catalog,public,pgmq,vault,extensions
as $$
declare v_key text; v_connector public.booking_connector_registry%rowtype; v_consent uuid; v_job uuid; v_hash text; v_ip_hash text; v_cipher text; v_msg bigint;
begin
 if p_category not in ('STANDARD','HEALTH') or p_mandate_accepted is distinct from true then raise exception 'valid_mandate_required'; end if;
 if p_category='HEALTH' and p_health_consent is distinct from true then raise exception 'explicit_health_consent_required'; end if;
 if p_category='STANDARD' and coalesce(p_health_consent,false) then raise exception 'unexpected_health_consent'; end if;
 if p_ip is null or length(p_ip)>100 or p_payload is null or octet_length(p_payload::text)>8000 then raise exception 'invalid_payload'; end if;
 if exists(select 1 from jsonb_object_keys(p_payload) k where k not in ('first_name','last_name','email','phone','tax_code')) then raise exception 'unsupported_personal_data_field'; end if;
 if coalesce(length(p_payload->>'first_name'),0)<1 or coalesce(length(p_payload->>'last_name'),0)<1 then raise exception 'name_required'; end if;
 if length(coalesce(p_payload->>'first_name',''))>80 or length(coalesce(p_payload->>'last_name',''))>80 or length(coalesce(p_payload->>'email',''))>254 or length(coalesce(p_payload->>'phone',''))>32 or length(coalesce(p_payload->>'tax_code',''))>16 then raise exception 'personal_data_too_long'; end if;
 select * into v_connector from public.booking_connector_registry where connector_key=p_connector_key and enabled=true and approval_status='approved' for share;
 if not found then raise exception 'connector_not_available'; end if;
 if v_connector.category<>p_category then raise exception 'connector_category_mismatch'; end if;
 select decrypted_secret into v_key from vault.decrypted_secrets where name='portale_booking_aes256_key' limit 1;
 if v_key is null then raise exception 'encryption_key_unavailable'; end if;
 v_hash:=encode(digest(gen_random_uuid()::text||v_key,'sha256'),'hex');
 v_ip_hash:=encode(digest(p_ip||v_key,'sha256'),'hex');
 v_cipher:=encode(pgp_sym_encrypt(p_payload::text,v_key,'cipher-algo=aes256,compress-algo=0'),'base64');
 insert into public.consent_logs(anonymous_hash,category,ip_hash,policy_version,mandate_text,mandate_accepted,health_consent)
 values(v_hash,p_category,v_ip_hash,p_policy_version,p_mandate_text,true,coalesce(p_health_consent,false)) returning consent_id into v_consent;
 insert into public.booking_jobs(consent_id,connector_key,category,status,encrypted_payload,expires_at)
 values(v_consent,p_connector_key,p_category,'QUEUED',v_cipher,now()+interval '30 minutes') returning job_id into v_job;
 v_msg:=pgmq.send('booking_jobs',jsonb_build_object('job_id',v_job));
 update public.booking_jobs set queue_message_id=v_msg where job_id=v_job;
 return jsonb_build_object('job_id',v_job,'status','QUEUED','expires_at',now()+interval '30 minutes');
end;
$$;

create or replace function public.booking_get_worker_secret() returns text
language sql security definer set search_path=pg_catalog,vault
as $$ select decrypted_secret from vault.decrypted_secrets where name='portale_booking_worker_secret' limit 1 $$;

create or replace function public.booking_dequeue_job() returns table(message_id bigint,job_id uuid)
language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
declare v record;
begin
 select * into v from pgmq.read('booking_jobs',30,1) limit 1;
 if v.msg_id is null then return; end if;
 return query select v.msg_id,(v.message->>'job_id')::uuid;
end;
$$;

create or replace function public.booking_fail_job(p_job_id uuid,p_message_id bigint,p_failure_code text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
declare v_job public.booking_jobs%rowtype;
begin
 select * into v_job from public.booking_jobs where job_id=p_job_id for update;
 if not found then perform pgmq.delete('booking_jobs',p_message_id); return false; end if;
 update public.booking_jobs set status='FAILED',encrypted_payload='',failure_code=left(coalesce(p_failure_code,'booking_failed'),80),updated_at=now(),payload_deleted_at=now() where job_id=p_job_id;
 perform pgmq.delete('booking_jobs',p_message_id);
 return true;
end;
$$;

create or replace function public.cleanup_expired_booking_jobs() returns integer
language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
declare v_count integer:=0; v_deleted integer:=0; v_message record;
begin
 for v_message in select msg_id from pgmq.q_booking_jobs where enqueued_at<now()-interval '30 minutes' loop
  perform pgmq.delete('booking_jobs',v_message.msg_id); v_count:=v_count+1;
 end loop;
 delete from public.booking_jobs where expires_at<=now() or (status in ('FAILED','CONFIRMED') and updated_at<now()-interval '30 minutes');
 get diagnostics v_deleted=row_count;
 return v_count+v_deleted;
end;
$$;

revoke all on function public.booking_create_job(text,text,text,text,text,boolean,boolean,jsonb) from public,anon,authenticated;
revoke all on function public.booking_get_worker_secret() from public,anon,authenticated;
revoke all on function public.booking_dequeue_job() from public,anon,authenticated;
revoke all on function public.booking_fail_job(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.cleanup_expired_booking_jobs() from public,anon,authenticated;
grant execute on function public.booking_create_job(text,text,text,text,text,boolean,boolean,jsonb) to service_role;
grant execute on function public.booking_get_worker_secret() to service_role;
grant execute on function public.booking_dequeue_job() to service_role;
grant execute on function public.booking_fail_job(uuid,bigint,text) to service_role;

DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='portale-booking-zero-retention-cleanup') THEN
  PERFORM cron.schedule('portale-booking-zero-retention-cleanup','* * * * *','select public.cleanup_expired_booking_jobs();');
 END IF;
 IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='portale-booking-worker-every-minute') THEN
  PERFORM cron.schedule('portale-booking-worker-every-minute','* * * * *',$job$
   select net.http_post(
    url:='https://eivmktaoxyynjhhwmeri.supabase.co/functions/v1/portale-booking-worker',
    headers:=jsonb_build_object('Content-Type','application/json','x-booking-worker-secret',(select decrypted_secret from vault.decrypted_secrets where name='portale_booking_worker_secret' limit 1)),
    body:='{}'::jsonb
   );
  $job$);
 END IF;
END $$;
