-- Fixes "infinite recursion detected in policy for relation
-- channel_partner_members" — hit live testing partner-app's /dashboard.
-- 0018's "user can view own channel partner membership rows" policy queried
-- channel_partner_members from within its own USING clause, which reapplies
-- the same policy to the subquery and recurses forever — the exact same bug
-- 0003/0004 already hit and fixed for household_members. Every other 0018
-- policy that subqueries channel_partner_members (channel_partners,
-- channel_partner_tier_history, partner_credit_purchases, partner_credits)
-- inherits the same recursion the moment that subquery runs, even though
-- the failure was only directly observed on the membership table itself —
-- so all of them get repointed at the same SECURITY DEFINER helper used to
-- break the cycle, not just the one that was caught.
create or replace function private.current_user_channel_partner_ids()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select channel_partner_id from channel_partner_members where user_id = auth.uid();
$$;

drop policy "partner members can view own partner" on channel_partners;
create policy "partner members can view own partner" on channel_partners
  for select using (id in (select private.current_user_channel_partner_ids()));

drop policy "user can view own channel partner membership rows" on channel_partner_members;
create policy "user can view own channel partner membership rows" on channel_partner_members
  for select using (
    user_id = auth.uid()
    or channel_partner_id in (select private.current_user_channel_partner_ids())
  );

drop policy "partner members can view own tier history" on channel_partner_tier_history;
create policy "partner members can view own tier history" on channel_partner_tier_history
  for select using (channel_partner_id in (select private.current_user_channel_partner_ids()));

drop policy "partner members can view own purchases" on partner_credit_purchases;
create policy "partner members can view own purchases" on partner_credit_purchases
  for select using (channel_partner_id in (select private.current_user_channel_partner_ids()));

drop policy "partner members can create own purchase requests" on partner_credit_purchases;
create policy "partner members can create own purchase requests" on partner_credit_purchases
  for insert with check (
    channel_partner_id in (select private.current_user_channel_partner_ids())
    and status = 'awaiting_payment'
  );

drop policy "partner members can view own credits" on partner_credits;
create policy "partner members can view own credits" on partner_credits
  for select using (channel_partner_id in (select private.current_user_channel_partner_ids()));
