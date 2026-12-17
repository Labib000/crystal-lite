-- A review, the check-in on last month's goals and next month's new goals
-- all go in together, so a failure can't leave half of it saved.
create or replace function public.save_review(
  p_employee     uuid,
  p_manager      uuid,
  p_month        date,
  p_q            smallint,
  p_a            smallint,
  p_t            smallint,
  p_comment      text,
  p_ai_flags     jsonb default '[]'::jsonb,
  p_goal_updates jsonb default '[]'::jsonb,
  p_new_goals    jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  review_id uuid;
  item jsonb;
begin
  insert into public.reviews (employee_id, manager_id, month, output_quality, attendance, teamwork, comment, ai_flags)
  values (p_employee, p_manager, p_month, p_q, p_a, p_t, p_comment, coalesce(p_ai_flags, '[]'::jsonb))
  on conflict (employee_id, month) do update
    set manager_id = excluded.manager_id,
        output_quality = excluded.output_quality,
        attendance = excluded.attendance,
        teamwork = excluded.teamwork,
        comment = excluded.comment,
        ai_flags = excluded.ai_flags
  returning id into review_id;

  -- only this person's goals that were meant for this month
  for item in select * from jsonb_array_elements(coalesce(p_goal_updates, '[]'::jsonb)) loop
    update public.goals
       set status = item->>'status'
     where id = (item->>'id')::uuid
       and employee_id = p_employee
       and target_month = p_month;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_new_goals, '[]'::jsonb)) loop
    insert into public.goals (employee_id, set_in_review_id, target_month, text, measure, ai_suggested)
    values (p_employee, review_id, (p_month + interval '1 month')::date, item->>'text',
            nullif(item->>'measure', ''), coalesce((item->>'ai_suggested')::boolean, false));
  end loop;

  return review_id;
end;
$$;

revoke all on function public.save_review(uuid, uuid, date, smallint, smallint, smallint, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_review(uuid, uuid, date, smallint, smallint, smallint, text, jsonb, jsonb, jsonb) to service_role;
