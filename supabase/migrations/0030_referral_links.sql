-- Self-service referral links: every channel partner gets a unique code to
-- share (kintrusts.com/sign-up?ref=CODE) — no upfront bulk-credit purchase
-- needed. When a customer signs up through it and later actually pays (a
-- real Stripe payment, not a gifted credit), the partner earns a % of what
-- was paid. This is deliberately a separate, non-overlapping revenue stream
-- from the Director override commission: that one only fires on gifted-
-- credit redemptions (recordDirectorCommission, triggered from
-- api/stripe/checkout's redemption branch); this one only fires on real
-- Stripe payments (recordReferralCommission, triggered from the
-- checkout.session.completed webhook) — no double-counting risk by
-- construction.

-- ── Channel partner referral code + rate ────────────────────────────────
alter table channel_partners add column referral_code text;
alter table channel_partners add column referral_commission_percent numeric not null default 10
  check (referral_commission_percent >= 0 and referral_commission_percent <= 100);

-- Backfill every existing partner with a unique code before enforcing
-- not-null/unique — new rows (both createChannelPartner and self-signup via
-- handle_new_user below) generate one at insert time going forward.
update channel_partners
set referral_code = upper(substr(md5(random()::text || id::text), 1, 8))
where referral_code is null;

alter table channel_partners alter column referral_code set not null;
alter table channel_partners add constraint channel_partners_referral_code_key unique (referral_code);

-- ── Attribution ──────────────────────────────────────────────────────────
-- Captured once, at signup, via the ?ref=CODE link — not re-attributable
-- later. Only ever set for a plain customer signup (referral_code metadata
-- is only ever sent by that form), so no new branch is needed in
-- handle_new_user() below — it's resolved once, before the existing
-- shared "insert into profiles" that already runs for every signup path.
alter table profiles add column referred_by_channel_partner_id uuid references channel_partners(id) on delete set null;

-- ── Referral commission ledger ──────────────────────────────────────────
-- Same shape as director_commission_payouts (0025_channel_partner_directors.sql).
create table channel_partner_referral_commissions (
  id uuid primary key default gen_random_uuid(),
  channel_partner_id uuid not null references channel_partners(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  plan_id uuid references plans(id) on delete set null,
  bundle_type text not null check (bundle_type in ('wills_bundle', 'trusts_bundle')),
  base_cents int not null check (base_cents >= 0),
  commission_percent_at_payout numeric not null,
  commission_cents int not null check (commission_cents >= 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'paid')),
  paid_by uuid references auth.users(id),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id)
);

alter table channel_partner_referral_commissions enable row level security;

-- Reuses the already-existing, already-safe helper from
-- 0019_fix_channel_partner_members_rls_recursion.sql — deliberately not
-- writing a fresh ad-hoc policy, since this session already hit two
-- separate RLS recursion/visibility bugs from doing that.
create policy "partner members can view own referral commissions" on channel_partner_referral_commissions
  for select using (channel_partner_id in (select private.current_user_channel_partner_ids()));

create policy "admins can manage channel_partner_referral_commissions" on channel_partner_referral_commissions
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- ── Signup wiring ────────────────────────────────────────────────────────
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
  invited_by_director_id uuid := nullif(new.raw_user_meta_data->>'invited_by_director_id', '')::uuid;
  invited_director_business_name text := new.raw_user_meta_data->>'invited_director_business_name';
  invited_director_override_commission_percent text :=
    new.raw_user_meta_data->>'invited_director_override_commission_percent';
  referral_code_input text := new.raw_user_meta_data->>'referral_code';
  referred_partner_id uuid;
  new_household_id uuid;
  new_channel_partner_id uuid;
  new_director_id uuid;
begin
  if referral_code_input is not null then
    select id into referred_partner_id from public.channel_partners where referral_code = referral_code_input;
  end if;

  insert into public.profiles (id, role, referred_by_channel_partner_id)
  values (new.id, coalesce(invited_role, 'customer'), referred_partner_id);

  if channel_partner_business_name is not null then
    insert into public.channel_partners (business_name, status, director_id, referral_code)
    values (
      channel_partner_business_name,
      'pending',
      invited_by_director_id,
      upper(substr(md5(random()::text || new.id::text), 1, 8))
    )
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
