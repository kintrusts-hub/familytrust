-- Fixes a real gap found live testing: a director's own dashboard
-- (partner-app/src/app/dashboard/director-section.tsx) queries
-- channel_partners with the session-bound client (RLS-scoped, not
-- service-role) filtered to director_id = their own directorId — but
-- channel_partners only had a SELECT policy for a partner viewing their
-- OWN record ("partner members can view own partner"), nothing letting a
-- director view partners assigned to them. RLS silently returned an empty
-- list rather than erroring, so a director-recruited partner (correctly
-- created with director_id set — verified directly in the database) never
-- showed up on the director's "Partners you oversee" table.
create policy "directors can view own team partners" on channel_partners
  for select using (director_id in (select private.current_user_director_ids()));
