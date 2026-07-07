-- Supports couple pricing: a single order can cover two household members'
-- plans of the same bundle_type (one payment, both finalized) instead of
-- each spouse paying individually. plan_id remains the paying user's own
-- plan; partner_plan_id is the linked household member's matching plan,
-- set only when the checkout route detects one is eligible.
alter table orders add column partner_plan_id uuid references plans(id) on delete set null;
