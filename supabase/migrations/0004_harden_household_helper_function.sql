-- Resolves two security-advisor warnings introduced by 0003: the
-- current_user_household_ids() helper lived in the `public` schema, which
-- PostgREST auto-exposes as a callable REST RPC endpoint
-- (/rest/v1/rpc/current_user_household_ids) to both anon and authenticated
-- roles. It's only meant to be used internally by the household_members RLS
-- policy, not called directly. Moving it to a `private` schema (not in
-- PostgREST's exposed-schema list) removes the REST endpoint entirely, while
-- RLS policies can still call it via a fully-qualified name since policy
-- evaluation happens inside Postgres, not through the REST API.
create schema if not exists private;

create or replace function private.current_user_household_ids()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select household_id from household_members where user_id = auth.uid();
$$;

drop policy "user can view own household membership rows" on household_members;

create policy "user can view own household membership rows" on household_members
  for select using (
    user_id = auth.uid()
    or household_id in (select private.current_user_household_ids())
  );

drop function if exists public.current_user_household_ids();
