-- Run once in Supabase → SQL Editor. Safe to run more than once.
-- Lets an admin set the tuition per semester of each program at each school, because tuition
-- depends on the course taken. A program with no value here uses the school's usual tuition
-- (colleges.tuition), so nothing breaks for programs you have not priced yet.

alter table public.college_programs
  add column if not exists tuition integer
  check (tuition is null or tuition >= 0);

comment on column public.college_programs.tuition is
  'Tuition per semester in pesos for this program at this school. NULL = use colleges.tuition. 0 = free.';

-- Admins already manage college_programs through supabase/college-units.sql.
-- Signed-in students only need to read it, which the existing select policy already allows.
