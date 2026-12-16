create or replace function public.start_university_quiz_sanitized(
  p_user_id uuid,
  p_subject_id text,
  p_mode text default 'exam'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_questions jsonb;
begin
  if p_user_id is null or p_subject_id is null or p_mode not in ('exam','practice') then
    raise exception 'Richiesta non valida';
  end if;

  v_result := public.start_university_quiz_v2(p_user_id, p_subject_id, p_mode);

  if coalesce((v_result->>'allowed')::boolean, false) then
    select coalesce(
      jsonb_agg(q - 'risposta_corretta' - 'spiegazione' order by ord.n),
      '[]'::jsonb
    )
    into v_questions
    from jsonb_array_elements(coalesce(v_result->'questions','[]'::jsonb))
      with ordinality as ord(q,n);

    v_result := jsonb_set(v_result, '{questions}', v_questions, true);
  end if;

  return v_result;
end;
$function$;

create or replace function public.get_university_quiz_review(
  p_user_id uuid,
  p_attempt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_attempt private.university_quiz_attempts%rowtype;
  v_questions jsonb;
begin
  if p_user_id is null or p_attempt_id is null then
    raise exception 'Richiesta non valida';
  end if;

  select *
  into v_attempt
  from private.university_quiz_attempts a
  where a.id = p_attempt_id
    and a.user_id = p_user_id
    and a.status = 'completed';

  if not found then
    return jsonb_build_object('completed', false);
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'testo_domanda', d.testo_domanda,
        'opzioni', d.opzioni,
        'risposta_corretta', d.risposta_corretta,
        'spiegazione', d.spiegazione,
        'risposta_utente', v_attempt.answers ->> d.id
      )
      order by ord.n
    ),
    '[]'::jsonb
  )
  into v_questions
  from unnest(v_attempt.question_ids) with ordinality as ord(id,n)
  join public.domande d on d.id = ord.id;

  return jsonb_build_object(
    'completed', true,
    'attempt_id', v_attempt.id,
    'score', v_attempt.score,
    'total', v_attempt.total_questions,
    'questions', v_questions
  );
end;
$function$;

revoke all on function public.start_university_quiz_sanitized(uuid,text,text) from public, anon, authenticated;
grant execute on function public.start_university_quiz_sanitized(uuid,text,text) to service_role;

revoke all on function public.get_university_quiz_review(uuid,uuid) from public, anon, authenticated;
grant execute on function public.get_university_quiz_review(uuid,uuid) to service_role;
