-- Gates self-signup channel partners behind admin/director approval instead
-- of activating instantly, and lets a Director invite his own team
-- directly (pre-assigned to him, landing in his own approval queue) rather
-- than every partner having to go through admin by hand.
--
-- Admin-created partners (createChannelPartner, admin/channel-partners/
-- actions.ts — never sets channel_partner_business_name) and admin-invited
-- directors are untouched: they don't go through the branch this migration
-- changes, so they still land 'active' immediately, same as today.

alter table channel_partners drop constraint channel_partners_status_check;
alter table channel_partners add constraint channel_partners_status_check
  check (status in ('pending', 'active', 'suspended'));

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
  new_household_id uuid;
  new_channel_partner_id uuid;
  new_director_id uuid;
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(invited_role, 'customer'));

  if channel_partner_business_name is not null then
    -- Self-signup always starts 'pending' now — whether it's a plain public
    -- signup (invited_by_director_id null, only an admin can approve it) or
    -- a director's own invite (pre-assigned to him via director_id, so it
    -- also lands in his own approval queue).
    insert into public.channel_partners (business_name, status, director_id)
    values (channel_partner_business_name, 'pending', invited_by_director_id)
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
