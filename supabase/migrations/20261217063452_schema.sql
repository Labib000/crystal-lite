create extension if not exists pgcrypto with schema extensions;

create table public.employees (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  role            text not null default 'employee' check (role in ('manager', 'employee')),
  department      text not null,
  username        text not null unique check (username = lower(username)),
  pin_hash        text not null,
  status          text not null default 'active' check (status in ('active', 'archived')),
  archived_at     timestamptz,
  flag_type       text check (flag_type in ('needs_attention', 'top_performer', 'probation', 'new_joiner')),
  flag_note       text,
  flagged_at      timestamptz,
  flagged_by      uuid references public.employees (id) on delete set null,
  failed_attempts int not null default 0,
  locked_until    timestamptz,
  created_at      timestamptz not null default now()
);

create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references public.employees (id) on delete cascade,
  manager_id     uuid references public.employees (id) on delete set null,
  month          date not null check (extract(day from month) = 1),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance     smallint not null check (attendance between 1 and 5),
  teamwork       smallint not null check (teamwork between 1 and 5),
  comment        text not null default '',
  ai_flags       jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (employee_id, month)
);

create table public.goals (
  id               uuid primary key default gen_random_uuid(),
  employee_id      uuid not null references public.employees (id) on delete cascade,
  set_in_review_id uuid references public.reviews (id) on delete cascade,
  target_month     date not null check (extract(day from target_month) = 1),
  text             text not null,
  measure          text,
  status           text not null default 'open' check (status in ('open', 'met', 'partly', 'missed')),
  ai_suggested     boolean not null default false,
  created_at       timestamptz not null default now()
);

create index goals_employee_month_idx on public.goals (employee_id, target_month);

create table public.ai_cache (
  cache_key  text primary key,
  payload    jsonb not null,
  created_at timestamptz not null default now()
);


create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger reviews_touch_updated_at
  before update on public.reviews
  for each row execute function public.touch_updated_at();


create or replace function public.hash_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_pin is null or p_pin !~ '^\d{4}$' then
    raise exception 'PIN must be exactly 4 digits';
  end if;
  return extensions.crypt(p_pin, extensions.gen_salt('bf'));
end;
$$;


-- result is 'ok', 'invalid' or 'locked'. Unknown and archived users both get
-- 'invalid' so the login form can't be used to find out who exists.
create or replace function public.verify_login(p_username text, p_pin text)
returns table (id uuid, name text, role text, result text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  e public.employees%rowtype;
  attempts int;
begin
  select * into e from public.employees where username = lower(trim(p_username));

  if not found or e.status <> 'active' then
    return query select null::uuid, null::text, null::text, 'invalid'::text;
    return;
  end if;

  if e.locked_until is not null and e.locked_until > now() then
    return query select null::uuid, null::text, null::text, 'locked'::text;
    return;
  end if;

  if e.pin_hash = extensions.crypt(coalesce(p_pin, ''), e.pin_hash) then
    update public.employees set failed_attempts = 0, locked_until = null where employees.id = e.id;
    return query select e.id, e.name, e.role, 'ok'::text;
    return;
  end if;

  attempts := e.failed_attempts + 1;

  -- 5 strikes -> locked for 5 minutes, counter starts again after that
  if attempts >= 5 then
    update public.employees
       set failed_attempts = 0, locked_until = now() + interval '5 minutes'
     where employees.id = e.id;
    return query select null::uuid, null::text, null::text, 'locked'::text;
  else
    update public.employees set failed_attempts = attempts where employees.id = e.id;
    return query select null::uuid, null::text, null::text, 'invalid'::text;
  end if;
end;
$$;


-- Nothing is reachable with the public keys. Only the Next.js server talks
-- to the database, using the secret key.
alter table public.employees enable row level security;
alter table public.reviews   enable row level security;
alter table public.goals     enable row level security;
alter table public.ai_cache  enable row level security;

revoke all on public.employees, public.reviews, public.goals, public.ai_cache from anon, authenticated;
grant all on public.employees, public.reviews, public.goals, public.ai_cache to service_role;

revoke all on function public.hash_pin(text)              from public, anon, authenticated;
revoke all on function public.verify_login(text, text)    from public, anon, authenticated;
revoke all on function public.touch_updated_at()          from public, anon, authenticated;
grant execute on function public.hash_pin(text)           to service_role;
grant execute on function public.verify_login(text, text) to service_role;
