create or replace function private.operator_write_audit_event()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare
 row_data jsonb; wid uuid; entity_id text; event_name text; safe_details jsonb;
begin
 if tg_op='DELETE' then row_data:=to_jsonb(old); else row_data:=to_jsonb(new); end if;
 wid:=(row_data->>'workspace_id')::uuid;
 entity_id:=row_data->>'id';
 event_name:=lower(tg_table_name)||'.'||lower(tg_op);
 safe_details:=jsonb_strip_nulls(jsonb_build_object('status',row_data->>'status','department',row_data->>'department','area',row_data->>'area'));
 insert into public.operator_audit_events(workspace_id,actor_id,event_type,entity_type,entity_id,outcome,details)
 values(wid,auth.uid(),event_name,tg_table_name,entity_id,'success',safe_details);
 if tg_op='DELETE' then return old; end if;
 return new;
end; $$;
revoke all on function private.operator_write_audit_event() from public,anon,authenticated;
