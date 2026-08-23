-- Adds joint-trust support: a trust plan can name two co-grantors in one
-- instrument instead of one. Both columns are nullable/additive so every
-- existing plans/documents row (and every wills_bundle row) is unaffected
-- and application code treats null identically to 'individual'.
-- See TRUSTS_REQUIREMENTS.md §6.

alter table plans add column trust_structure text;
alter table plans add constraint plans_trust_structure_check
  check (trust_structure is null or trust_structure in ('individual', 'joint'));

-- Disambiguates the second pour_over_will row a joint-trust plan gets
-- (each spouse still needs their own separate will — a will can't be
-- joint). Every other document row, for every plan, stays null.
alter table documents add column grantor_slot text;
alter table documents add constraint documents_grantor_slot_check
  check (grantor_slot is null or grantor_slot in ('grantor_1', 'grantor_2'));
