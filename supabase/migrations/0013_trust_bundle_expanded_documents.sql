-- Expands the Trusts bundle's v1 document set from 3 to 8 documents (see
-- dashboard/actions.ts TRUST_V1_DOCUMENT_TYPES): adds a Bill of Transfer
-- (personal_property_assignment — already an allowed document_type value
-- from the 0001_init.sql check constraint, reserved for exactly this) plus
-- the four incapacity/healthcare documents the Wills bundle already offers.
-- No schema change is needed, only backfilling `documents` rows for any
-- trusts_bundle plan created before this change so its dashboard shows all
-- eight document cards.
insert into documents (plan_id, document_type)
select p.id, doc_type
from plans p
cross join (values
  ('durable_poa'),
  ('healthcare_poa'),
  ('advance_directive'),
  ('hipaa_authorization'),
  ('personal_property_assignment')
) as needed(doc_type)
where p.plan_type = 'trusts_bundle'
  and not exists (
    select 1 from documents d
    where d.plan_id = p.id and d.document_type = needed.doc_type
  );
