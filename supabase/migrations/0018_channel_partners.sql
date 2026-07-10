-- Channel Partner Program (bulk-purchase resellers, partner.kintrusts.com) —
-- see GO_TO_MARKET.md §9 for the full design. Additive only: no changes to
-- existing plans/documents/orders behavior for direct customers.
--
-- Naming note: "partner" already means something else in this schema
-- (orders.partner_plan_id / lib/householdPricing.ts = a linked spouse's
-- plan, for couple pricing). Every table/column here is prefixed
-- channel_partner_/partner_credit_ to avoid colliding with that meaning.

-- ── Channel partners ──────────────────────────────────────────────────────
create table channel_partners (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_name text,
  contact_phone text,
  primary_state text,
  primary_city text,
  -- Non-exclusive territories (§9 decision log) — primary_state/city is
  -- informational only, never used to gate or restrict anything.
  current_tier text not null default 'bronze' check (current_tier in ('bronze', 'silver', 'gold', 'platinum')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

-- Links auth.users to a channel_partners row — lets a partner's staff log in
-- and see the shared dashboard. Same shape as household_members.
create table channel_partner_members (
  id uuid primary key default gen_random_uuid(),
  channel_partner_id uuid not null references channel_partners(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (channel_partner_id, user_id)
);

-- One row per year a partner's tier was (re)computed — drives
-- channel_partners.current_tier rather than being hand-maintained, and gives
-- a paper trail for "why was I downgraded" (see §9 decision log: annual
-- re-qualification, tier can only rise mid-year, never fall until Jan 1).
create table channel_partner_tier_history (
  id uuid primary key default gen_random_uuid(),
  channel_partner_id uuid not null references channel_partners(id) on delete cascade,
  year int not null,
  units_purchased int not null default 0,
  tier text not null check (tier in ('bronze', 'silver', 'gold', 'platinum')),
  changed_at timestamptz not null default now(),
  unique (channel_partner_id, year)
);

-- One row per bulk-buy request. Payment is Zelle/ACH (§9 decision log — no
-- Stripe here), so there's no automatic confirmation hook: reference_code is
-- what an admin matches against the incoming bank transfer to confirm this
-- specific request (see §9.3 flow 1). unit_price_cents/tier_at_purchase are
-- locked in at request time, not retroactively repriced if the partner's
-- tier changes later.
create table partner_credit_purchases (
  id uuid primary key default gen_random_uuid(),
  channel_partner_id uuid not null references channel_partners(id) on delete cascade,
  bundle_type text not null check (bundle_type in ('wills_bundle', 'trusts_bundle')),
  quantity int not null check (quantity > 0),
  unit_price_cents int not null check (unit_price_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  tier_at_purchase text not null check (tier_at_purchase in ('bronze', 'silver', 'gold', 'platinum')),
  reference_code text not null unique,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'paid', 'cancelled')),
  confirmed_by uuid references auth.users(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

-- One row per individual redeemable unit — minted once an admin confirms
-- payment on the purchase it belongs to. invited_email locks redemption to
-- that exact address (§9.6 decision: "redemption email lock").
create table partner_credits (
  id uuid primary key default gen_random_uuid(),
  channel_partner_id uuid not null references channel_partners(id) on delete cascade,
  purchase_id uuid not null references partner_credit_purchases(id) on delete cascade,
  bundle_type text not null check (bundle_type in ('wills_bundle', 'trusts_bundle')),
  redemption_code text not null unique,
  status text not null default 'available' check (status in ('available', 'invited', 'redeemed', 'expired')),
  invited_email text,
  invited_at timestamptz,
  redeemed_by_user_id uuid references auth.users(id),
  redeemed_plan_id uuid references plans(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Traces a $0 order back to the credit that covered it (distinct from the
-- existing partner_plan_id column, which is the couple-pricing spouse link —
-- see the naming note above).
alter table orders add column redeemed_partner_credit_id uuid references partner_credits(id) on delete set null;

-- ── Row Level Security ───────────────────────────────────────────────────
alter table channel_partners enable row level security;
alter table channel_partner_members enable row level security;
alter table channel_partner_tier_history enable row level security;
alter table partner_credit_purchases enable row level security;
alter table partner_credits enable row level security;

create policy "partner members can view own partner" on channel_partners
  for select using (
    id in (select channel_partner_id from channel_partner_members where user_id = auth.uid())
  );

create policy "admins can manage channel_partners" on channel_partners
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

create policy "user can view own channel partner membership rows" on channel_partner_members
  for select using (
    user_id = auth.uid()
    or channel_partner_id in (select channel_partner_id from channel_partner_members where user_id = auth.uid())
  );

create policy "admins can manage channel_partner_members" on channel_partner_members
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

create policy "partner members can view own tier history" on channel_partner_tier_history
  for select using (
    channel_partner_id in (select channel_partner_id from channel_partner_members where user_id = auth.uid())
  );

create policy "admins can manage channel_partner_tier_history" on channel_partner_tier_history
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

create policy "partner members can view own purchases" on partner_credit_purchases
  for select using (
    channel_partner_id in (select channel_partner_id from channel_partner_members where user_id = auth.uid())
  );

-- Partners can self-serve request a bulk purchase (mirrors how customers
-- insert their own orders row in api/stripe/checkout) — but only ever into
-- 'awaiting_payment'; moving a purchase to 'paid' happens only through the
-- admin "Confirm Payment Received" action (service-role, §9.3 flow 1), never
-- a partner-writable transition.
create policy "partner members can create own purchase requests" on partner_credit_purchases
  for insert with check (
    channel_partner_id in (select channel_partner_id from channel_partner_members where user_id = auth.uid())
    and status = 'awaiting_payment'
  );

create policy "admins can manage partner_credit_purchases" on partner_credit_purchases
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- No insert/update policy for partner members here, deliberately — issuing
-- credits (on payment confirmation) and inviting customers (available ->
-- invited) are both privileged, money-equivalent actions that go through
-- service-role server actions with their own app-level checks, same pattern
-- as inviteHouseholdMember in lib/invite-actions.ts.
create policy "partner members can view own credits" on partner_credits
  for select using (
    channel_partner_id in (select channel_partner_id from channel_partner_members where user_id = auth.uid())
  );

create policy "admins can manage partner_credits" on partner_credits
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- ── Partner signup wiring ────────────────────────────────────────────────
-- Extends the new-user trigger (0007) to recognize a channel-partner signup
-- (partner.kintrusts.com's own signup form, §9.1 decision 3 — not built yet)
-- via a channel_partner_business_name metadata key, the same mechanism
-- invited_role/invited_household_id already use. A partner signup creates a
-- channel_partners + channel_partner_members row instead of the customer
-- auto-household — profiles.role stays 'customer' either way, since
-- "is this user a partner" is answered by channel_partner_members, not a
-- new profiles.role value (avoids touching the main app's role-based
-- redirect logic in lib/dal.ts for a portal it doesn't serve).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invited_role text := new.raw_user_meta_data->>'invited_role';
  invited_household_id uuid := nullif(new.raw_user_meta_data->>'invited_household_id', '')::uuid;
  invited_household_role text := coalesce(new.raw_user_meta_data->>'invited_household_role', 'member');
  channel_partner_business_name text := new.raw_user_meta_data->>'channel_partner_business_name';
  new_household_id uuid;
  new_channel_partner_id uuid;
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(invited_role, 'customer'));

  if channel_partner_business_name is not null then
    insert into public.channel_partners (business_name)
    values (channel_partner_business_name)
    returning id into new_channel_partner_id;

    insert into public.channel_partner_members (channel_partner_id, user_id, role)
    values (new_channel_partner_id, new.id, 'owner');
  elsif invited_household_id is not null then
    insert into public.household_members (household_id, user_id, role)
    values (invited_household_id, new.id, invited_household_role);
  elsif invited_role is null then
    insert into public.households default values returning id into new_household_id;
    insert into public.household_members (household_id, user_id, role)
    values (new_household_id, new.id, 'primary');
  end if;

  return new;
end;
$$;
