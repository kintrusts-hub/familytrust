-- Removes the Platinum tier (40% off) — nobody had reached it yet
-- (confirmed: no channel_partners.current_tier, channel_partner_tier_history,
-- or partner_credit_purchases row anywhere uses it), and once referred
-- customers also started getting their own 10% off (0030_referral_links.sql
-- / lib/referralCommissions.ts), margin at 40% off wholesale plus a
-- director's override commission on top was too thin to justify keeping.
-- Gold (51+ units/year, 30% off) is now the uncapped top tier. See
-- GO_TO_MARKET.md §9 decision log.
alter table channel_partners drop constraint channel_partners_current_tier_check;
alter table channel_partners add constraint channel_partners_current_tier_check
  check (current_tier in ('bronze', 'silver', 'gold'));

alter table channel_partner_tier_history drop constraint channel_partner_tier_history_tier_check;
alter table channel_partner_tier_history add constraint channel_partner_tier_history_tier_check
  check (tier in ('bronze', 'silver', 'gold'));

alter table partner_credit_purchases drop constraint partner_credit_purchases_tier_at_purchase_check;
alter table partner_credit_purchases add constraint partner_credit_purchases_tier_at_purchase_check
  check (tier_at_purchase in ('bronze', 'silver', 'gold'));
