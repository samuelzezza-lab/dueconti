-- Return only the private receipt object paths associated with an account.
create or replace function public.samuel_account_receipt_paths(p_user_id uuid)
returns table(path text)
language sql
stable
security definer
set search_path = ''
as $function$
  select distinct o.name
  from storage.objects o
  where o.bucket_id = 'household-receipts'
    and (
      o.name like '%/' || p_user_id::text || '/%'
      or exists (
        select 1 from public.household_receipts r
        where r.image_path = o.name and (r.uploaded_by = p_user_id or r.paid_by = p_user_id)
      )
    );
$function$;
revoke all on function public.samuel_account_receipt_paths(uuid) from public, anon, authenticated;
grant execute on function public.samuel_account_receipt_paths(uuid) to service_role;
