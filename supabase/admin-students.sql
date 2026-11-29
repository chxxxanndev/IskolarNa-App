-- Run once in Supabase → SQL Editor. Lets admins list and edit students on the Admin → Students screen,
-- and stops students from promoting themselves to admin.
-- Review it against your existing policies on `profiles` first: it ADDS policies, it does not remove yours.

-- Is the signed-in user an admin? SECURITY DEFINER so the check can read `profiles`
-- without running into profiles' own row-level security (which would recurse).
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

-- Admins can read every profile (the Students list, the Backend status counts).
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

-- Admins can edit any profile (name, level, strand, municipality, scholarship need).
drop policy if exists "Admins update all profiles" on public.profiles;
create policy "Admins update all profiles"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Only an admin (or the SQL editor, where there is no signed-in user) may change a profile's role.
-- Without this, a student could call the API with their own anon key and set role = 'admin'
-- if your "update own profile" policy allows every column.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();
