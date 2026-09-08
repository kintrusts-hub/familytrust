-- Partner Program redesign (referral-link-only, three flat tiers): Partner
-- (30% flat referral commission), Team Lead (a director with no parent —
-- 5%-ish override on their team's partner sales), Program Lead (a director
-- with child directors reporting to them — 10%-ish override on the whole
-- network's partner sales). "Team Lead" / "Program Lead" are UI labels
-- derived from tree position, not new roles/tables — see lib/directors.ts.
--
-- Bulk credit purchase (partner_credits, partner_credit_purchases,
-- channel_partner_tier_history, the Bronze/Silver/Gold wholesale tier) is
-- retired as of this migration: no new code path writes to those tables
-- going forward. Deliberately NOT dropped here — they hold real historical
-- purchase/redemption data and this is a one-way, hard-to-reverse action;
-- leave that decision to a separate, explicit cleanup if ever wanted.

-- ── Director hierarchy: one level of self-reference ─────────────────────
-- A director with parent_director_id = null and 1+ partners assigned to
-- them displays as "Team Lead"; a director with 1+ child directors
-- displays as "Program Lead". Max depth of 2 (a director with a parent
-- can never itself become a parent) is enforced in the app layer
-- (admin/directors/actions.ts's assignParentDirector), not here — same
-- "business rule in TS, not SQL" pattern as the 0-100 percent checks
-- already in this table.
alter table directors add column parent_director_id uuid references directors(id) on delete set null;
alter table directors add constraint directors_parent_not_self check (parent_director_id is null or parent_director_id <> id);

-- New directors most commonly start as a Team Lead (no downline of their
-- own yet); an admin bumps this to the Program Lead rate (10) once they
-- actually pick up child directors. Existing directors keep whatever rate
-- they already had — not silently rewritten by this migration.
alter table directors alter column override_commission_percent set default 5;

-- A Program Lead needs to see the partners under every Team Lead reporting
-- to them, not just partners assigned directly to them (which is normally
-- none, since partners attach at the Team Lead level).
create policy "directors can view child directors" on directors
  for select using (
    parent_director_id in (select director_id from director_members where user_id = auth.uid())
  );

create policy "directors can view network partners" on channel_partners
  for select using (
    director_id in (
      select id from directors
      where parent_director_id in (select director_id from director_members where user_id = auth.uid())
    )
  );

-- ── Partner referral rate: flat 30% for everyone, no volume tiering ─────
alter table channel_partners alter column referral_commission_percent set default 30;
update channel_partners set referral_commission_percent = 30;

-- ── director_commission_payouts: key off a paid order, not a redeemed credit ─
-- The old trigger (a partner_credits row getting redeemed) no longer
-- exists now that bulk purchase is retired. New rows key off orders.id
-- instead. partner_credit_id is kept and made nullable rather than
-- dropped, so existing historical payout rows (which all have one) stay
-- intact and queryable.
alter table director_commission_payouts alter column partner_credit_id drop not null;
alter table director_commission_payouts add column order_id uuid references orders(id) on delete cascade;
alter table director_commission_payouts add constraint director_commission_payouts_has_source
  check (partner_credit_id is not null or order_id is not null);
-- One order can now generate up to two payout rows (a Team Lead's override
-- and, if that Team Lead has a parent, the Program Lead's override too) —
-- unique per (director_id, order_id), not per order_id alone. Multiple
-- legacy rows with order_id null don't conflict (Postgres treats NULLs as
-- distinct in a unique constraint).
alter table director_commission_payouts add constraint director_commission_payouts_director_order_key
  unique (director_id, order_id);
