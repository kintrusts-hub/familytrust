-- Fixes "infinite recursion detected in policy for relation
-- director_members" — hit live testing partner-app's /dashboard, same class
-- of bug as 0019_fix_channel_partner_members_rls_recursion.sql (and 0003/
-- 0004 before it for household_members): 0025's "user can view own director
-- membership rows" policy queried director_members from within its own
-- USING clause, which reapplies the same policy to the subquery and
-- recurses forever. director_commission_payouts' policy has the same
-- subquery shape and inherits the same recursion the moment it runs, even
-- though only director_members' policy was directly observed failing — so
-- both get repointed at a SECURITY DEFINER helper used to break the cycle,
-- mirroring 0019 exactly.
create or replace function private.current_user_director_ids()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select director_id from director_members where user_id = auth.uid();
$$;

drop policy "director members can view own director" on directors;
create policy "director members can view own director" on directors
  for select using (id in (select private.current_user_director_ids()));

drop policy "user can view own director membership rows" on director_members;
create policy "user can view own director membership rows" on director_members
  for select using (
    user_id = auth.uid()
    or director_id in (select private.current_user_director_ids())
  );

drop policy "director members can view own commission payouts" on director_commission_payouts;
create policy "director members can view own commission payouts" on director_commission_payouts
  for select using (director_id in (select private.current_user_director_ids()));
