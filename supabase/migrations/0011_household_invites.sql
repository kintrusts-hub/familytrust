-- Tracks household invites so the app can actually show pending/accepted
-- status, resend, and cancel them — previously inviteHouseholdMember just
-- called the Supabase Auth invite API directly with no record of it
-- anywhere in our own schema, so an invite was invisible to the inviter
-- until (if ever) the invited person completed signup.
create table household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  email text not null,
  invited_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz
);

alter table household_invites enable row level security;

-- Read-only for household members — all writes (insert on send, delete on
-- cancel, update on resend) go through invite-actions.ts's service-role
-- client, same restricted-write pattern as households/household_members.
create policy "household members can view invites for their household" on household_invites
  for select using (
    household_id in (select household_id from household_members where user_id = auth.uid())
  );

-- Extends the 0007 trigger: when an invited member completes signup, also
-- mark their invite accepted (matched by household + email, since that's
-- the only link available — household_invites has no auth.users FK for the
-- invitee, who doesn't have an account yet when the invite is sent).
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
  new_household_id uuid;
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(invited_role, 'customer'));

  if invited_household_id is not null then
    insert into public.household_members (household_id, user_id, role)
    values (invited_household_id, new.id, invited_household_role);

    update public.household_invites
    set status = 'accepted', accepted_at = now()
    where household_id = invited_household_id
      and email = new.email
      and status = 'pending';
  elsif invited_role is null then
    insert into public.households default values returning id into new_household_id;
    insert into public.household_members (household_id, user_id, role)
    values (new_household_id, new.id, 'primary');
  end if;

  return new;
end;
$$;
