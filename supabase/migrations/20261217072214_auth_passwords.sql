-- Switch from 4-digit PINs to real passwords, plus what we need for
-- change-password and email resets.

alter table public.employees rename column pin_hash to password_hash;

alter table public.employees
  add column email                text unique check (email = lower(email)),
  add column must_change_password boolean not null default false,
  add column token_version        int not null default 0,
  add column password_changed_at  timestamptz;

drop function public.verify_login(text, text);
drop function public.hash_pin(text);


create or replace function public.hash_password(p_password text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_password is null
     or length(p_password) < 8
     or octet_length(p_password) > 72      -- bcrypt ignores anything past 72 bytes
     or p_password !~ '[A-Za-z]'
     or p_password !~ '[0-9]' then
    raise exception 'Password must be 8-72 characters with at least one letter and one number';
  end if;
  return extensions.crypt(p_password, extensions.gen_salt('bf', 10));
end;
$$;


-- login can be the username or the email
create or replace function public.verify_login(p_login text, p_password text)
returns table (id uuid, name text, role text, token_version int, must_change_password boolean, result text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  e public.employees%rowtype;
  attempts int;
  login text := lower(trim(p_login));
begin
  select * into e from public.employees where username = login or email = login limit 1;

  if not found or e.status <> 'active' then
    return query select null::uuid, null::text, null::text, null::int, null::boolean, 'invalid'::text;
    return;
  end if;

  if e.locked_until is not null and e.locked_until > now() then
    return query select null::uuid, null::text, null::text, null::int, null::boolean, 'locked'::text;
    return;
  end if;

  if e.password_hash = extensions.crypt(coalesce(p_password, ''), e.password_hash) then
    update public.employees set failed_attempts = 0, locked_until = null where employees.id = e.id;
    return query select e.id, e.name, e.role, e.token_version, e.must_change_password, 'ok'::text;
    return;
  end if;

  attempts := e.failed_attempts + 1;

  if attempts >= 5 then
    update public.employees
       set failed_attempts = 0, locked_until = now() + interval '5 minutes'
     where employees.id = e.id;
    return query select null::uuid, null::text, null::text, null::int, null::boolean, 'locked'::text;
  else
    update public.employees set failed_attempts = attempts where employees.id = e.id;
    return query select null::uuid, null::text, null::text, null::int, null::boolean, 'invalid'::text;
  end if;
end;
$$;


create or replace function public.check_password(p_id uuid, p_password text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.employees
    where id = p_id and password_hash = extensions.crypt(coalesce(p_password, ''), password_hash)
  );
$$;


-- bumping token_version kills every token issued before this change
create or replace function public.set_password(p_id uuid, p_password text, p_must_change boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_version int;
begin
  update public.employees
     set password_hash        = public.hash_password(p_password),
         token_version        = token_version + 1,
         must_change_password = p_must_change,
         failed_attempts      = 0,
         locked_until         = null,
         password_changed_at  = now()
   where id = p_id
  returning token_version into new_version;

  if new_version is null then
    raise exception 'Employee not found';
  end if;
  return new_version;
end;
$$;


create table public.password_resets (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  token_hash  text not null unique,
  expires_at  timestamptz not null default now() + interval '30 minutes',
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index password_resets_employee_idx on public.password_resets (employee_id, created_at);

alter table public.password_resets enable row level security;
revoke all on public.password_resets from anon, authenticated;
grant all on public.password_resets to service_role;

revoke all on function public.hash_password(text)                  from public, anon, authenticated;
revoke all on function public.verify_login(text, text)             from public, anon, authenticated;
revoke all on function public.check_password(uuid, text)           from public, anon, authenticated;
revoke all on function public.set_password(uuid, text, boolean)    from public, anon, authenticated;
grant execute on function public.hash_password(text)               to service_role;
grant execute on function public.verify_login(text, text)          to service_role;
grant execute on function public.check_password(uuid, text)        to service_role;
grant execute on function public.set_password(uuid, text, boolean) to service_role;


-- demo accounts: example.com is a reserved domain, so no real inboxes here
update public.employees set email = username || '@example.com';
update public.employees
   set password_hash = public.hash_password(case when role = 'manager' then 'Crystal@2026' else 'Welcome@2026' end),
       password_changed_at = now();
