-- Account deletion: a self-service request-based flow with a 30-day grace
-- period, rather than instant hard-delete. GDPR/CCPA-style "right to
-- delete" laws expect deletion to be accessible and timely, but a grace
-- period is standard practice — it lets a user cancel an accidental or
-- coerced request, and gives time to apply the one real retention
-- exception this schema has (financial records, below).
alter table profiles add column deletion_requested_at timestamptz;

grant update (deletion_requested_at) on profiles to authenticated;

-- Financial/order records are commonly required to be retained for
-- accounting/tax purposes even after the associated account is deleted, so
-- orders survive account deletion with the personal link removed
-- (anonymized) instead of being cascade-deleted like everything else.
alter table orders alter column user_id drop not null;
alter table orders drop constraint orders_user_id_fkey;
alter table orders add constraint orders_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete set null;

-- Runs daily (see cron.schedule below) to actually purge accounts whose
-- grace period has elapsed. SECURITY DEFINER since deleting from auth.users
-- needs privilege beyond what request-time RLS grants a regular user.
create or replace function private.purge_accounts_pending_deletion()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_user_id uuid;
begin
  for target_user_id in
    select id from profiles
    where deletion_requested_at is not null
      and deletion_requested_at <= now() - interval '30 days'
  loop
    -- Storage objects aren't relational, so cascading foreign keys never
    -- reach them — every document PDF is stored at `${user_id}/...`, so
    -- this purges all of this user's files by folder prefix before the
    -- DB rows disappear.
    delete from storage.objects
    where bucket_id = 'documents'
      and (storage.foldername(name))[1] = target_user_id::text;

    -- Cascades to profiles, plans, documents, document_versions,
    -- document_party_roles, bequests, intake_responses, parties, and
    -- household_members. orders is detached above, not deleted.
    delete from auth.users where id = target_user_id;
  end loop;
end;
$$;

create extension if not exists pg_cron;

select cron.schedule(
  'purge-accounts-pending-deletion',
  '0 3 * * *',
  $$select private.purge_accounts_pending_deletion();$$
);
