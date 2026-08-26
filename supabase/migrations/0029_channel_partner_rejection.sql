-- Adds a reject path for pending self-signups. Before this, admin/directors
-- could only Approve a pending partner — a spam or bad-faith signup had no
-- clean way to be declined and just sat pending forever. 'rejected' is kept
-- as a distinct status (not deleted) so there's an audit trail; the
-- existing "status !== 'active'" guards in requestPurchase/inviteCustomer
-- (partner-app/src/app/dashboard/actions.ts) already block a rejected
-- partner from buying credits or inviting customers, same as pending.
alter table channel_partners drop constraint channel_partners_status_check;
alter table channel_partners add constraint channel_partners_status_check
  check (status in ('pending', 'active', 'suspended', 'rejected'));
