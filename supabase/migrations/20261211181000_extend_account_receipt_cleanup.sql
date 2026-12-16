-- Include receipt images from sole-member households that are removed with their owner.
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
        where r.image_path = o.name
          and (r.uploaded_by = p_user_id or r.paid_by = p_user_id)
      )
      or exists (
        select 1
        from public.household_receipts r
        join public.households h on h.id = r.household_id
        where r.image_path = o.name
          and h.created_by = p_user_id
          and not exists (
            select 1 from public.household_members m
            where m.household_id = h.id and m.user_id <> p_user_id
          )
      )
    );
$function$;
revoke all on function public.samuel_account_receipt_paths(uuid) from public, anon, authenticated;
grant execute on function public.samuel_account_receipt_paths(uuid) to service_role;
