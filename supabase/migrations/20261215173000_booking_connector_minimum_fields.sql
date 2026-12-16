alter table public.booking_connector_registry add column if not exists allowed_fields text[] not null default array['first_name','last_name','email','phone','tax_code'];
alter table public.booking_connector_registry add column if not exists required_fields text[] not null default '{}';
alter table public.booking_connector_registry drop constraint if exists booking_connector_registry_allowed_fields_check;
alter table public.booking_connector_registry add constraint booking_connector_registry_allowed_fields_check check (
 allowed_fields <@ array['first_name','last_name','email','phone','tax_code']::text[]
 and required_fields <@ allowed_fields
);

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
 select * into v_connector from public.booking_connector_registry where connector_key=p_connector_key and enabled=true and approval_status='approved' for share;
 if not found then raise exception 'connector_not_available'; end if;
 if v_connector.category<>p_category then raise exception 'connector_category_mismatch'; end if;
 if exists(select 1 from jsonb_object_keys(p_payload) k where not (k=any(v_connector.allowed_fields))) then raise exception 'field_not_allowed_by_connector'; end if;
 if exists(select 1 from unnest(v_connector.required_fields) f where coalesce(p_payload->>f,'')='') then raise exception 'required_connector_field_missing'; end if;
 if length(coalesce(p_payload->>'first_name',''))>80 or length(coalesce(p_payload->>'last_name',''))>80 or length(coalesce(p_payload->>'email',''))>254 or length(coalesce(p_payload->>'phone',''))>32 or length(coalesce(p_payload->>'tax_code',''))>16 then raise exception 'personal_data_too_long'; end if;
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

create or replace function public.booking_complete_job(p_job_id uuid,p_receipt jsonb)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,pgmq,vault,extensions
as $$
declare v_key text; v_status text; v_message_id bigint;
begin
 if p_receipt is null or octet_length(p_receipt::text)>8000 then raise exception 'invalid_receipt'; end if;
 select status,queue_message_id into v_status,v_message_id from public.booking_jobs where job_id=p_job_id for update;
 if not found or v_status not in ('SEARCHING_SLOT','WAITING_USER_OTP') then raise exception 'job_not_confirmable'; end if;
 select decrypted_secret into v_key from vault.decrypted_secrets where name='portale_booking_aes256_key' limit 1;
 if v_key is null then raise exception 'encryption_key_unavailable'; end if;
 update public.booking_jobs set status='CONFIRMED',encrypted_payload='',encrypted_receipt=encode(pgp_sym_encrypt(p_receipt::text,v_key,'cipher-algo=aes256,compress-algo=0'),'base64'),receipt_expires_at=now()+interval '30 minutes',payload_deleted_at=now(),updated_at=now() where job_id=p_job_id;
 if v_message_id is not null then perform pgmq.delete('booking_jobs',v_message_id); end if;
 return true;
end;
$$;

revoke all on function public.booking_create_job(text,text,text,text,text,boolean,boolean,jsonb) from public,anon,authenticated;
revoke all on function public.booking_complete_job(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.booking_create_job(text,text,text,text,text,boolean,boolean,jsonb) to service_role;
grant execute on function public.booking_complete_job(uuid,jsonb) to service_role;
