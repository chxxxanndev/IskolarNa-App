-- Run once in Supabase → SQL Editor (after, or together with, admin-students.sql).
-- Adds "academic colleges" inside each school (e.g. College of Computing Studies inside JRMSU)
-- and lets every program offered by a school belong to one of them.
-- Safe to run more than once.
--
-- Note: this assumes public.colleges.id is a uuid (the app already treats new college ids as uuids).

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- 1. The academic colleges of a school.
create table if not exists public.college_units (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  name text not null,
  short text,
  created_at timestamptz not null default now()
);

create index if not exists college_units_college_id_idx on public.college_units (college_id);

-- 2. Which academic college a program belongs to. Deleting an academic college keeps its
--    programs offered by the school (they simply become "Other programs").
alter table public.college_programs
  add column if not exists unit_id uuid references public.college_units(id) on delete set null;

-- 3. Row-level security: any signed-in user can read; only admins can change.
alter table public.college_units enable row level security;

drop policy if exists "Signed-in users read college units" on public.college_units;
create policy "Signed-in users read college units"
  on public.college_units for select
  to authenticated
  using (true);

drop policy if exists "Admins manage college units" on public.college_units;
create policy "Admins manage college units"
  on public.college_units for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Admins must be able to update college_programs (to move a program between academic colleges).
-- If you already have a policy that allows this, this one simply adds to it.
drop policy if exists "Admins manage college programs" on public.college_programs;
create policy "Admins manage college programs"
  on public.college_programs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
