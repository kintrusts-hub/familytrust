-- Lets a Director recruit their own Team Leads directly, the same way a
-- Director already recruits Partners (0027_partner_approval_and_director_
-- invites.sql). A Director invites a Team Lead by email; handle_new_user()
-- reads invited_parent_director_id to create the new directors row already
-- pointing at the inviting Director (parent_director_id) and landing it
-- 'pending' — in that Director's own approval queue. Depth stays 2: only a
-- top-level Director (parent_director_id null) may invite Team Leads, and
-- that rule is enforced in the app layer (inviteTeamLead in
-- partner-app/.../dashboard/actions.ts), same place as assignParentDirector's
-- one-level cap. Admin keeps full control and can approve/reject any
-- director regardless of parent.
--
-- Admin-created / admin-invited directors are unaffected: they pass no
-- invited_parent_director_id, so they still land top-level and 'active',
-- exactly as before.

-- ── Director approval states (mirror channel_partners) ──────────────────
-- 'pending'  : invited by a Director, awaiting approval (by that Director or admin)
-- 'rejected' : declined — kept as a distinct status for an audit trail, not deleted
alter table directors drop constraint directors_status_check;
alter table directors add constraint directors_status_check
  check (status in ('pending', 'active', 'suspended', 'rejected'));

-- ── Signup wiring ────────────────────────────────────────────────────────
-- Same function as 0030_referral_links.sql, with one addition: the director
-- branch now reads invited_parent_director_id and sets parent_director_id +
-- status accordingly. Also aligns the override default with 0034's table
-- default (5, the Team Lead rate) instead of the stale 10 — admin bumps it
-- on the director's page when they take on a downline.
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
