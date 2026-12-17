-- Adding someone needs the row and the password hash in one go, otherwise a
-- failure halfway leaves an account nobody can sign in to.
create or replace function public.create_employee(
  p_name       text,
  p_department text,
  p_username   text,
  p_email      text,
  p_role       text,
  p_password   text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.employees (name, department, username, email, role, password_hash, must_change_password, password_changed_at)
  values (p_name, p_department, lower(p_username), lower(nullif(p_email, '')), p_role,
          public.hash_password(p_password), true, now())
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.create_employee(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_employee(text, text, text, text, text, text) to service_role;
