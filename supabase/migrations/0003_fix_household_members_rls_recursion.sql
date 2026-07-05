-- Fixes "infinite recursion detected in policy for relation household_members"
-- (hit in production on the /dashboard query). The original policy queried
-- household_members from within its own USING clause, which reapplies the
-- same policy to the subquery, recursing forever. Standard fix: a
-- SECURITY DEFINER function that looks up the caller's household IDs,
-- bypassing RLS for that inner lookup (it runs as the function owner, which
-- in a Supabase migration context has BYPASSRLS), breaking the recursion.
create or replace function public.current_user_household_ids()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select household_id from household_members where user_id = auth.uid();
$$;

drop policy "user can view own household membership rows" on household_members;

create policy "user can view own household membership rows" on household_members
  for select using (
    user_id = auth.uid()
    or household_id in (select current_user_household_ids())
  );
