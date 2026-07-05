-- Makes the new-user trigger read invite metadata set by
-- src/lib/invite-actions.ts (inviteUserByEmail's `data` option ends up in
-- auth.users.raw_user_meta_data), so an invited household member or staff
-- account gets the right profile role / household link automatically at
-- signup, instead of always defaulting to a plain customer.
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
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(invited_role, 'customer'));

  if invited_household_id is not null then
    insert into public.household_members (household_id, user_id, role)
    values (invited_household_id, new.id, invited_household_role);
  end if;

  return new;
end;
$$;
