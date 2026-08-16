-- Enforces "an approved rule must have a certification from an attorney
-- actually licensed in that state, covering that exact document type" as a
-- database invariant — not just an application-level check in the approve
-- server action, which a direct API call or a future admin tool could
-- bypass. This is what the certification/audit-trail workflow
-- (0020_attorney_review.sql) actually needs to be worth anything: an
-- approved row provably traces to a licensed attorney's signed letter, not
-- just "someone with admin access clicked a button."
create or replace function private.enforce_approval_certification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cert rule_certifications%rowtype;
  attorney_states text[];
  rule_state_code text;
begin
  if new.status <> 'approved' then
    return new;
  end if;

  if new.certification_id is null then
    raise exception 'Cannot approve a rule without an attached attorney certification';
  end if;

  select * into cert from rule_certifications where id = new.certification_id;
  if not found then
    raise exception 'Certification % not found', new.certification_id;
  end if;

  if cert.jurisdiction_id <> new.jurisdiction_id then
    raise exception 'Certification is for a different jurisdiction than this rule';
  end if;

  if not (new.document_type = any(cert.document_types)) then
    raise exception 'Certification does not cover document type %', new.document_type;
  end if;

  select state_code into rule_state_code from jurisdictions where id = new.jurisdiction_id;
  select licensed_states into attorney_states from attorneys where id = cert.attorney_id;
  if attorney_states is null or not (rule_state_code = any(attorney_states)) then
    raise exception 'Certifying attorney is not licensed in this rule''s state';
  end if;

  return new;
end;
$$;

create trigger enforce_approval_certification
  before insert or update on document_type_rules
  for each row execute function private.enforce_approval_certification();
