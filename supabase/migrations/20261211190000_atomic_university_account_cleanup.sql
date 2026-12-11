-- Remove all account-linked quiz attempts, limits, unlocks, active subject and flashcard progress atomically.
create or replace function public.samuel_delete_university_user_data(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_user_id is null then raise exception 'User id is required.'; end if;

  -- Remove dependent and user-specific records in one transaction.
  delete from private.university_quiz_seen_questions where user_id = p_user_id;
  delete from private.university_quiz_attempts where user_id = p_user_id;
  delete from private.university_quiz_unlocks where user_id = p_user_id;
  delete from private.university_quiz_quota_windows where user_id = p_user_id;
  delete from private.university_active_subjects where user_id = p_user_id;
  delete from private.flashcard_progress where user_id = p_user_id;

  -- Remove the account-specific throttling bucket; IP-only buckets are not account identifiers.
  delete from private.university_quiz_rate_limits where bucket = 'user:' || p_user_id::text;

  return true;
end
$function$;
revoke all on function public.samuel_delete_university_user_data(uuid) from public, anon, authenticated;
grant execute on function public.samuel_delete_university_user_data(uuid) to service_role;
