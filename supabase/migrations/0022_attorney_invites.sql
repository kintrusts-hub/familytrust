-- Extends the invite-aware signup trigger (0006_invite_aware_signup.sql) to
-- also handle attorney invites — same mechanism as household member/staff
-- invites (src/lib/invite-actions.ts's inviteUserByEmail `data` option ends
-- up in auth.users.raw_user_meta_data), so an invited attorney gets their
-- attorneys row created automatically at signup instead of needing a
-- separate manual step after they accept.
--
-- The bar number and licensed states travel through the invite metadata
-- (set by the admin at invite time, not entered by the attorney) rather
-- than being something the attorney fills in during signup — self-reported
-- credentials would defeat the point of 0021's approval-certification
-- trigger, which relies on licensed_states actually having been vetted.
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
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(invited_role, 'customer'));

  if invited_household_id is not null then
    insert into public.household_members (household_id, user_id, role)
    values (invited_household_id, new.id, invited_household_role);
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

  return new;
end;
$$;
