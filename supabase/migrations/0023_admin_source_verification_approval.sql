-- Adds a second path to approval, alongside attorney certification
-- (0021_certification_required_for_approval.sql): an admin can approve a
-- rule directly against the government source already cited on the row
-- (rule_source_citation/rule_source_url — the same fields rule-form.tsx
-- already labels "what a reviewer checks before approving"), instead of
-- waiting on an attorney certification. A single unavailable attorney
-- shouldn't block the whole pipeline, but which path approved a given rule
-- stays fully visible in the data (approved_via), not blurred together —
-- so it's always possible to tell an attorney-certified rule from an
-- admin-verified one.
alter table document_type_rules
  add column approved_via text check (approved_via in ('attorney_certification', 'admin_source_verification'));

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
    new.approved_via := null;
    return new;
  end if;

  if new.certification_id is not null then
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

    new.approved_via := 'attorney_certification';

  elsif new.rule_source_url is not null and new.rule_source_url <> '' and private.current_user_is_admin() then
    -- Admin path: requires the row to already cite a real source URL —
    -- validateSourceUrl() (lib/urlValidation.ts) confirms it actually
    -- resolves before it's ever saved via createRule, so this isn't a
    -- rubber stamp, just a lighter-weight one than a signed attorney
    -- letter. Explicitly requires current_user_is_admin() so an attorney
    -- can't use this as a shortcut around uploading their own
    -- certification — the two paths are meant to stay distinct, not merge
    -- into "whoever's faster."
    new.approved_via := 'admin_source_verification';

  else
    raise exception 'Cannot approve a rule without either an attorney certification or an admin-checked source URL';
  end if;

  return new;
end;
$$;
