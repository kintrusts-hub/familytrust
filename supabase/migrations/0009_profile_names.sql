-- Display-name fields for the account settings page (a "Welcome, {name}"
-- greeting and a basic profile form) — nothing in the schema captured an
-- account-level name before this; the only name previously available was a
-- specific plan's testator, which belongs to that plan, not the account.
alter table profiles add column first_name text;
alter table profiles add column last_name text;

-- profiles had no UPDATE policy at all before this (users could only view
-- their own row). Column-level GRANT restricts self-service writes to just
-- the display-name fields, so RLS being row-scoped can't be used to let a
-- user set their own `role` to 'admin' via a direct PostgREST call (RLS
-- polices which rows; this is what stops which columns).
revoke update on profiles from authenticated;
grant update (first_name, last_name) on profiles to authenticated;

create policy "users can update own profile" on profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());
