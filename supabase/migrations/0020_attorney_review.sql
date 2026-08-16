-- Attorney review workflow: gives approving a legal rule a real,
-- state-scoped credential behind it instead of just "any admin clicked
-- Approve" (0014_legal_rules_admin_access.sql's reviewed_by is just an
-- email string with no license check). Reuses the existing
-- /admin/legal-rules screens rather than a separate app — this migration
-- only adds the data an attorney-scoped version of those screens needs.

-- ── Attorneys ────────────────────────────────────────────────────────────
-- A row here is what makes a user an "attorney" in this system — separate
-- from profiles.role (customer/admin), since admin access to the rest of
-- /admin (customers, orders, analytics) doesn't imply a law license, and
-- reviewing rules doesn't require that broader access either. A user can
-- hold both a profiles.role = 'admin' row and an attorneys row.
create table attorneys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  full_name text not null,
  bar_number text not null,
  licensed_states text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table attorneys enable row level security;

-- Same recursion-safe pattern as private.current_user_is_admin()
-- (0005_roles.sql) — used by every policy below that needs to check
-- "is the current user a licensed attorney for this row's state" without
-- re-deriving that join inline everywhere.
create or replace function private.current_user_is_attorney()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from attorneys where user_id = auth.uid());
$$;

create policy "attorneys can view own row" on attorneys
  for select using (user_id = auth.uid());

create policy "admins can manage attorneys" on attorneys
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- ── Rule certifications ──────────────────────────────────────────────────
-- One signed letter can cover several document types for a state in a
-- single review session, rather than a separate upload per document type.
-- Each approved document_type_rules row links back to whichever
-- certification actually authorized it (column added further below).
create table rule_certifications (
  id uuid primary key default gen_random_uuid(),
  attorney_id uuid not null references attorneys(id) on delete restrict,
  jurisdiction_id uuid not null references jurisdictions(id) on delete restrict,
  document_types text[] not null,
  letter_storage_key text not null,
  signed_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table rule_certifications enable row level security;

create policy "attorneys can view own certifications" on rule_certifications
  for select using (
    exists (
      select 1 from attorneys
      where attorneys.id = rule_certifications.attorney_id and attorneys.user_id = auth.uid()
    )
  );

create policy "attorneys can create own certifications" on rule_certifications
  for insert with check (
    exists (
      select 1 from attorneys
      where attorneys.id = rule_certifications.attorney_id and attorneys.user_id = auth.uid()
    )
  );

create policy "admins can manage rule_certifications" on rule_certifications
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- ── Link approvals to their certification ────────────────────────────────
-- Nullable: existing rows (and any future admin-only correction) predate or
-- fall outside this workflow, so this can't be required at the DB level.
alter table document_type_rules add column certification_id uuid references rule_certifications(id);

-- ── Attorney access to document_type_rules, scoped to licensed states ────
-- Additive to 0014's admin-only policies (Postgres RLS OR's multiple
-- policies for the same command) — an attorney gets read/write, but only
-- for jurisdictions in their own licensed_states, never all 51.
create policy "attorneys can read rules in their licensed states" on document_type_rules
  for select using (
    exists (
      select 1 from attorneys
      join jurisdictions on jurisdictions.id = document_type_rules.jurisdiction_id
      where attorneys.user_id = auth.uid()
      and jurisdictions.state_code = any(attorneys.licensed_states)
    )
  );

create policy "attorneys can insert rules in their licensed states" on document_type_rules
  for insert with check (
    exists (
      select 1 from attorneys
      join jurisdictions on jurisdictions.id = document_type_rules.jurisdiction_id
      where attorneys.user_id = auth.uid()
      and jurisdictions.state_code = any(attorneys.licensed_states)
    )
  );

-- Covers both correcting a draft rule's fields and flipping status to
-- approved/retired — an attorney reviewing a state's rules needs to be able
-- to fix a wrong witness count, not just rubber-stamp whatever a prior
-- AI-assisted draft pass produced.
create policy "attorneys can update rules in their licensed states" on document_type_rules
  for update using (
    exists (
      select 1 from attorneys
      join jurisdictions on jurisdictions.id = document_type_rules.jurisdiction_id
      where attorneys.user_id = auth.uid()
      and jurisdictions.state_code = any(attorneys.licensed_states)
    )
  )
  with check (
    exists (
      select 1 from attorneys
      join jurisdictions on jurisdictions.id = document_type_rules.jurisdiction_id
      where attorneys.user_id = auth.uid()
      and jurisdictions.state_code = any(attorneys.licensed_states)
    )
  );

-- ── Same state-scoped access to research notes ───────────────────────────
create policy "attorneys can manage research notes in their licensed states" on state_research_notes
  for all using (
    exists (
      select 1 from attorneys
      join jurisdictions on jurisdictions.id = state_research_notes.jurisdiction_id
      where attorneys.user_id = auth.uid()
      and jurisdictions.state_code = any(attorneys.licensed_states)
    )
  )
  with check (
    exists (
      select 1 from attorneys
      join jurisdictions on jurisdictions.id = state_research_notes.jurisdiction_id
      where attorneys.user_id = auth.uid()
      and jurisdictions.state_code = any(attorneys.licensed_states)
    )
  );

-- ── Storage for uploaded certification letters ───────────────────────────
insert into storage.buckets (id, name, public)
values ('attorney-certifications', 'attorney-certifications', false)
on conflict (id) do nothing;

-- Objects are stored at `${attorney_id}/${filename}` — an attorney can only
-- read/write under their own attorney_id folder.
create policy "attorneys manage objects under their own attorney id folder"
  on storage.objects for all
  using (
    bucket_id = 'attorney-certifications'
    and exists (
      select 1 from attorneys
      where attorneys.user_id = auth.uid() and attorneys.id::text = (storage.foldername(name))[1]
    )
  )
  with check (
    bucket_id = 'attorney-certifications'
    and exists (
      select 1 from attorneys
      where attorneys.user_id = auth.uid() and attorneys.id::text = (storage.foldername(name))[1]
    )
  );

-- Admins can read every uploaded letter regardless of which attorney
-- uploaded it — this is the artifact an insurer or an audit would ask for.
create policy "admins can read all attorney-certifications objects" on storage.objects
  for select using (bucket_id = 'attorney-certifications' and private.current_user_is_admin());
