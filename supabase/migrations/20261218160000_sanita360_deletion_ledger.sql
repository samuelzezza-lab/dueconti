-- Durable deletion tombstones live in private Storage, outside DB and Storage backup exports.
-- The ledger contains only tenant/document UUIDs and timestamps; no clinical content.
do $$
begin
  if exists (select 1 from storage.buckets where id = 'sanita360-deletion-ledger' and public is true) then
    raise exception 'Deletion ledger bucket must remain private';
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('sanita360-deletion-ledger', 'sanita360-deletion-ledger', false, 1048576, array['application/json'])
  on conflict (id) do update set public = false;
end
$$;

create or replace function medora.apply_document_deletion_tombstone(
  p_organization_id uuid,
  p_document_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, medora, auth
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;

  delete from medora.qr_shares
  where organization_id = p_organization_id and document_id = p_document_id;

  delete from medora.patient_message_versions
  where organization_id = p_organization_id and document_id = p_document_id;

  delete from medora.documents
  where organization_id = p_organization_id and id = p_document_id;

  return true;
end;
$$;

revoke all on function medora.apply_document_deletion_tombstone(uuid, uuid) from public, anon, authenticated;
grant execute on function medora.apply_document_deletion_tombstone(uuid, uuid) to service_role;
