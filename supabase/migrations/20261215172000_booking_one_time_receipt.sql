alter table public.booking_jobs add column if not exists access_token_hash text;
alter table public.booking_jobs add column if not exists receipt_consumed_at timestamptz;
create index if not exists booking_jobs_access_token_hash_idx on public.booking_jobs(access_token_hash) where access_token_hash is not null;

create or replace function public.booking_create_job(
 p_connector_key text,p_category text,p_ip text,p_policy_version text,p_mandate_text text,
 p_mandate_accepted boolean,p_health_consent boolean,p_payload jsonb
) returns jsonb
language plpgsql security definer
set search_path=pg_catalog,public,pgmq,vault,extensions
as $$
declare v_key text; v_connector public.booking_connector_registry%rowtype; v_consent uuid; v_job uuid; v_hash text; v_ip_hash text; v_cipher text; v_msg bigint; v_access_token text;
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
 v_access_token:=encode(gen_random_bytes(32),'hex');
 v_cipher:=encode(pgp_sym_encrypt(p_payload::text,v_key,'cipher-algo=aes256,compress-algo=0'),'base64');
 insert into public.consent_logs(anonymous_hash,category,ip_hash,policy_version,mandate_text,mandate_accepted,health_consent)
 values(v_hash,p_category,v_ip_hash,p_policy_version,p_mandate_text,true,coalesce(p_health_consent,false)) returning consent_id into v_consent;
 insert into public.booking_jobs(consent_id,connector_key,category,status,encrypted_payload,access_token_hash,expires_at)
 values(v_consent,p_connector_key,p_category,'QUEUED',v_cipher,encode(digest(v_access_token,'sha256'),'hex'),now()+interval '30 minutes') returning job_id into v_job;
 v_msg:=pgmq.send('booking_jobs',jsonb_build_object('job_id',v_job));
 update public.booking_jobs set queue_message_id=v_msg where job_id=v_job;
 return jsonb_build_object('job_id',v_job,'access_token',v_access_token,'status','QUEUED','expires_at',now()+interval '30 minutes');
end;
$$;

create or replace function public.booking_set_job_state(p_job_id uuid,p_status text,p_failure_code text default null)
returns boolean language plpgsql security definer set search_path=pg_catalog,public
as $$
declare v_status text;
begin
 if p_status not in ('SEARCHING_SLOT','WAITING_USER_OTP','FAILED') then raise exception 'invalid_job_state'; end if;
 select status into v_status from public.booking_jobs where job_id=p_job_id for update;
 if not found then return false; end if;
 if (v_status='QUEUED' and p_status not in ('SEARCHING_SLOT','FAILED')) or (v_status='SEARCHING_SLOT' and p_status not in ('WAITING_USER_OTP','FAILED')) or (v_status='WAITING_USER_OTP' and p_status<>'FAILED') then raise exception 'invalid_state_transition'; end if;
 update public.booking_jobs set status=p_status,failure_code=case when p_status='FAILED' then left(coalesce(p_failure_code,'booking_failed'),80) else null end,updated_at=now(),encrypted_payload=case when p_status='FAILED' then '' else encrypted_payload end,payload_deleted_at=case when p_status='FAILED' then now() else null end where job_id=p_job_id;
 return true;
end;
$$;

create or replace function public.booking_complete_job(p_job_id uuid,p_receipt jsonb)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,vault,extensions
as $$
declare v_key text; v_status text;
begin
 if p_receipt is null or octet_length(p_receipt::text)>8000 then raise exception 'invalid_receipt'; end if;
 select status into v_status from public.booking_jobs where job_id=p_job_id for update;
 if not found or v_status not in ('SEARCHING_SLOT','WAITING_USER_OTP') then raise exception 'job_not_confirmable'; end if;
 select decrypted_secret into v_key from vault.decrypted_secrets where name='portale_booking_aes256_key' limit 1;
 if v_key is null then raise exception 'encryption_key_unavailable'; end if;
 update public.booking_jobs set status='CONFIRMED',encrypted_payload='',encrypted_receipt=encode(pgp_sym_encrypt(p_receipt::text,v_key,'cipher-algo=aes256,compress-algo=0'),'base64'),receipt_expires_at=now()+interval '30 minutes',payload_deleted_at=now(),updated_at=now() where job_id=p_job_id;
 return true;
end;
$$;

create or replace function public.booking_consume_receipt(p_job_id uuid,p_access_token text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,vault,extensions
as $$
declare v_job public.booking_jobs%rowtype; v_key text; v_receipt jsonb;
begin
 select * into v_job from public.booking_jobs where job_id=p_job_id for update;
 if not found or v_job.status<>'CONFIRMED' or v_job.receipt_consumed_at is not null or v_job.receipt_expires_at<=now() or v_job.access_token_hash<>encode(digest(p_access_token,'sha256'),'hex') then raise exception 'receipt_not_available'; end if;
 select decrypted_secret into v_key from vault.decrypted_secrets where name='portale_booking_aes256_key' limit 1;
 if v_key is null then raise exception 'encryption_key_unavailable'; end if;
 v_receipt:=pgp_sym_decrypt(decode(v_job.encrypted_receipt,'base64'),v_key)::jsonb;
 delete from public.booking_jobs where job_id=p_job_id;
 return v_receipt;
end;
$$;

create or replace function public.booking_get_job_status(p_job_id uuid,p_access_token text)
returns jsonb language sql security definer set search_path=pg_catalog,public,extensions
as $$
 select case when j.access_token_hash=encode(digest(p_access_token,'sha256'),'hex') and j.expires_at>now()
 then jsonb_build_object('status',j.status,'failure_code',j.failure_code,'expires_at',j.expires_at,'receipt_ready',j.status='CONFIRMED' and j.receipt_expires_at>now())
 else null end from public.booking_jobs j where j.job_id=p_job_id
$$;

revoke all on function public.booking_create_job(text,text,text,text,text,boolean,boolean,jsonb) from public,anon,authenticated;
revoke all on function public.booking_set_job_state(uuid,text,text) from public,anon,authenticated;
revoke all on function public.booking_complete_job(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.booking_consume_receipt(uuid,text) from public,anon,authenticated;
revoke all on function public.booking_get_job_status(uuid,text) from public,anon,authenticated;
grant execute on function public.booking_create_job(text,text,text,text,text,boolean,boolean,jsonb) to service_role;
grant execute on function public.booking_set_job_state(uuid,text,text) to service_role;
grant execute on function public.booking_complete_job(uuid,jsonb) to service_role;
grant execute on function public.booking_consume_receipt(uuid,text) to service_role;
grant execute on function public.booking_get_job_status(uuid,text) to service_role;
