-- Adds a Director role over the Channel Partner Program: a Director
-- oversees a group of channel partners and earns an override commission on
-- their partners' completed (redeemed) sales, tracked as a paid/unpaid
-- ledger. A Director can also independently run their own channel-partner
-- business — nothing here prevents a user from holding both a
-- channel_partner_members row and a director_members row.
--
-- Commission basis: KinTrusts has no visibility into what a channel partner
-- actually charges an end customer when they gift/resell a credit
-- (orders.amount_cents is 0 for every redeemed-credit order) — the only
-- real dollar figure tied to a specific sale is the wholesale unit price
-- KinTrusts received when the partner originally bought that credit
-- (partner_credit_purchases.unit_price_cents). So the override commission
-- is a % of that wholesale price, fired at redemption (a specific credit
-- actually used by an end customer), not at bulk-purchase time.

-- ── Directors ────────────────────────────────────────────────────────────
create table directors (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_name text,
  contact_phone text,
  override_commission_percent numeric not null default 10
    check (override_commission_percent >= 0 and override_commission_percent <= 100),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

-- Same shape as channel_partner_members — lets a director's staff log in
-- and see the shared dashboard.
create table director_members (
  id uuid primary key default gen_random_uuid(),
  director_id uuid not null references directors(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (director_id, user_id)
);

-- One director per partner (nullable — a partner with no director is
-- completely unaffected, which covers every existing partner today).
alter table channel_partners add column director_id uuid references directors(id) on delete set null;

-- The commission ledger — one row per redeemed credit that has an assigned
-- director. commission_percent_at_payout locks in the director's rate at
-- redemption time, same "never retroactively repriced" pattern as
-- partner_credit_purchases.tier_at_purchase.
create table director_commission_payouts (
  id uuid primary key default gen_random_uuid(),
  director_id uuid not null references directors(id) on delete cascade,
  channel_partner_id uuid not null references channel_partners(id) on delete cascade,
  partner_credit_id uuid not null references partner_credits(id) on delete cascade,
  bundle_type text not null check (bundle_type in ('wills_bundle', 'trusts_bundle')),
  base_cents int not null check (base_cents >= 0),
  commission_percent_at_payout numeric not null,
  commission_cents int not null check (commission_cents >= 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'paid')),
  paid_by uuid references auth.users(id),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (partner_credit_id)
);

-- ── Row Level Security ───────────────────────────────────────────────────
alter table directors enable row level security;
alter table director_members enable row level security;
alter table director_commission_payouts enable row level security;

create policy "director members can view own director" on directors
  for select using (
    id in (select director_id from director_members where user_id = auth.uid())
  );

create policy "admins can manage directors" on directors
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

create policy "user can view own director membership rows" on director_members
  for select using (
    user_id = auth.uid()
    or director_id in (select director_id from director_members where user_id = auth.uid())
  );

create policy "admins can manage director_members" on director_members
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- No insert/update policy for director members here, deliberately — a
-- channel partner has no visibility into this ledger at all (it's between
-- KinTrusts and the director, not something the overridden partner sees),
-- and recording/paying commission is a privileged, money-equivalent action
-- that goes through service-role server actions, same pattern as
-- partner_credits.
create policy "director members can view own commission payouts" on director_commission_payouts
  for select using (
    director_id in (select director_id from director_members where user_id = auth.uid())
  );

create policy "admins can manage director_commission_payouts" on director_commission_payouts
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- ── Signup wiring ────────────────────────────────────────────────────────
-- Redefines handle_new_user() to add the director-invite branch, but ALSO
-- restores two branches that 0022_attorney_invites.sql accidentally dropped
-- when it last redefined this function: the channel_partner_business_name
-- self-signup branch (0018) and the plain-customer auto-household branch
-- (0007) — confirmed live-broken via pg_get_functiondef before writing
-- this, with zero affected signups so far (no new users since 0022 landed).
-- Restoring the household branch also needed a fix 0022 itself was missing:
-- an attorney invite never sets invited_role, so without explicitly
-- excluding invited_attorney_bar_number here too, every attorney invite
-- would fall through into "plain customer" and incorrectly get an
-- auto-created household — the same exclusion the new director branch
-- needs for the same reason.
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
  invited_attorney_full_name text := new.raw_user_meta_data->>'invited_attorney_full_name';
  invited_attorney_bar_number text := new.raw_user_meta_data->>'invited_attorney_bar_number';
  invited_attorney_licensed_states text := new.raw_user_meta_data->>'invited_attorney_licensed_states';
  channel_partner_business_name text := new.raw_user_meta_data->>'channel_partner_business_name';
  invited_director_business_name text := new.raw_user_meta_data->>'invited_director_business_name';
  invited_director_override_commission_percent text :=
    new.raw_user_meta_data->>'invited_director_override_commission_percent';
  new_household_id uuid;
  new_channel_partner_id uuid;
  new_director_id uuid;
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
  elsif invited_role is null and invited_attorney_bar_number is null and invited_director_business_name is null then
    insert into public.households default values returning id into new_household_id;
    insert into public.household_members (household_id, user_id, role)
    values (new_household_id, new.id, 'primary');
  end if;

  if invited_attorney_bar_number is not null then
    insert into public.attorneys (user_id, full_name, bar_number, licensed_states)
    values (
      new.id,
      coalesce(invited_attorney_full_name, ''),
      invited_attorney_bar_number,
      string_to_array(invited_attorney_licensed_states, ',')
    );
  end if;

  if invited_director_business_name is not null then
    insert into public.directors (business_name, override_commission_percent)
    values (
      invited_director_business_name,
      coalesce(invited_director_override_commission_percent::numeric, 10)
    )
    returning id into new_director_id;

    insert into public.director_members (director_id, user_id, role)
    values (new_director_id, new.id, 'owner');
  end if;

  return new;
end;
$$;
