-- Hotfix: 0035_director_invites_team_leads.sql rebuilt handle_new_user() from
-- the 0030 body, which predates 0031_customer_support_codes.sql — so it
-- dropped the support_code value from the profiles insert. Because
-- profiles.support_code is NOT NULL (0031), every handle_new_user() insert
-- has been failing since 0035 went live:
--
--   ERROR: null value in column "support_code" of relation "profiles"
--          violates not-null constraint (SQLSTATE 23502)
--
-- That aborts the whole auth transaction, so GoTrue returns 500 on /invite
-- and /signup and no auth.users row is created. This breaks ALL invites
-- (director, team-lead, partner, household, attorney) and public customer
-- self-signup alike.
--
-- This restores the function to exactly 0035's logic (director
-- parent_director_id + pending/active, override default 5) WITH 0031's
-- support_code generation added back to the profiles insert. No schema
-- change — function body only.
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
  invited_parent_director_id uuid := nullif(new.raw_user_meta_data->>'invited_parent_director_id', '')::uuid;
  referral_code_input text := new.raw_user_meta_data->>'referral_code';
  referred_partner_id uuid;
  new_household_id uuid;
  new_channel_partner_id uuid;
  new_director_id uuid;
begin
  if referral_code_input is not null then
    select id into referred_partner_id from public.channel_partners where referral_code = referral_code_input;
  end if;

  insert into public.profiles (id, role, referred_by_channel_partner_id, support_code)
  values (
    new.id,
    coalesce(invited_role, 'customer'),
    referred_partner_id,
    upper(substr(md5(random()::text || new.id::text), 1, 8))
  );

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
    insert into public.directors (business_name, override_commission_percent, parent_director_id, status)
    values (
      invited_director_business_name,
      coalesce(invited_director_override_commission_percent::numeric, 5),
      invited_parent_director_id,
      case when invited_parent_director_id is not null then 'pending' else 'active' end
    )
    returning id into new_director_id;

    insert into public.director_members (director_id, user_id, role)
    values (new_director_id, new.id, 'owner');
  end if;

  return new;
end;
$$;
