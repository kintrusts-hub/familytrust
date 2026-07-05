-- Implements the entities in TECHNICAL_SPEC.md §1.
-- RLS: a user can read/write their own data; household members can *see*
-- (not edit) each other's plan status, matching the hybrid household model
-- in WILLS_REQUIREMENTS.md §11 (shared visibility into status, private
-- document-level answers).

create extension if not exists "pgcrypto";

-- ── Households ──────────────────────────────────────────────────────────
create table households (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table household_members (
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (household_id, user_id)
);

-- ── People named in documents ───────────────────────────────────────────
create table parties (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  party_type text not null default 'individual' check (party_type in ('individual', 'charity', 'organization')),
  address text,
  phone text,
  email text,
  relationship_label text,
  linked_user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ── Plans & documents ────────────────────────────────────────────────────
create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  household_id uuid references households(id) on delete set null,
  plan_type text not null default 'wills_bundle' check (plan_type in ('wills_bundle', 'trusts_bundle')),
  state_of_execution text not null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'ready', 'finalized')),
  created_at timestamptz not null default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  document_type text not null check (document_type in (
    'last_will', 'durable_poa', 'healthcare_poa', 'advance_directive', 'hipaa_authorization',
    'rlt', 'pour_over_will', 'certificate_of_trust', 'deed', 'retitling_letter', 'personal_property_assignment'
  )),
  included boolean not null default true,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'ready', 'finalized', 'signed_reported')),
  created_at timestamptz not null default now()
);

create table document_party_roles (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  party_id uuid not null references parties(id) on delete cascade,
  role text not null,
  priority_order int not null default 0
);

create table bequests (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  party_id uuid not null references parties(id) on delete cascade,
  asset_description text not null,
  share_type text not null check (share_type in ('specific_item', 'percentage', 'residuary')),
  share_value text
);

-- Normalized per-question intake answers, for save-and-resume
-- (WILLS_REQUIREMENTS.md §11; open question noted in TECHNICAL_SPEC.md §1).
create table intake_responses (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  question_key text not null,
  answer jsonb not null,
  updated_at timestamptz not null default now(),
  unique (plan_id, question_key)
);

-- ── Document generation, versioning & tamper-evidence (§10) ─────────────
create table document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  version_number int not null,
  status text not null default 'draft' check (status in ('draft', 'final', 'superseded')),
  generated_at timestamptz not null default now(),
  pdf_storage_key text,
  pdf_hash text,
  answer_snapshot jsonb,
  document_code text not null unique
);

create table document_signing_events (
  id uuid primary key default gen_random_uuid(),
  document_version_id uuid not null references document_versions(id) on delete cascade,
  self_reported_signed_date date,
  notes text,
  created_at timestamptz not null default now()
);

-- ── Legal ruleset (§3) — written by the counsel-review process, not end users ─
create table jurisdictions (
  id uuid primary key default gen_random_uuid(),
  state_code text not null unique
);

create table document_type_rules (
  id uuid primary key default gen_random_uuid(),
  jurisdiction_id uuid not null references jurisdictions(id) on delete cascade,
  document_type text not null,
  effective_start_date date not null default current_date,
  effective_end_date date,
  witness_count int,
  notarization_required boolean,
  self_proving_affidavit_available boolean,
  statutory_form_required boolean,
  statutory_form_text_ref text,
  holographic_wills_allowed boolean,
  minimum_age int,
  rule_source_citation text,
  reviewed_by text,
  reviewed_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'approved', 'retired'))
);

-- ── Payments (§13 freemium unlock model) ────────────────────────────────
create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references plans(id) on delete set null,
  bundle_type text not null,
  amount_cents int not null,
  currency text not null default 'usd',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  stripe_checkout_session_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── Row Level Security ───────────────────────────────────────────────────
alter table households enable row level security;
alter table household_members enable row level security;
alter table parties enable row level security;
alter table plans enable row level security;
alter table documents enable row level security;
alter table document_party_roles enable row level security;
alter table bequests enable row level security;
alter table intake_responses enable row level security;
alter table document_versions enable row level security;
alter table document_signing_events enable row level security;
alter table jurisdictions enable row level security;
alter table document_type_rules enable row level security;
alter table orders enable row level security;

create policy "household members can view their household" on households
  for select using (
    id in (select household_id from household_members where user_id = auth.uid())
  );

create policy "user can view own household membership rows" on household_members
  for select using (
    user_id = auth.uid()
    or household_id in (select household_id from household_members where user_id = auth.uid())
  );

create policy "owner manages own parties" on parties
  for all using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

create policy "owner manages own plans" on plans
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "household members can view linked plan status" on plans
  for select using (
    household_id in (select household_id from household_members where user_id = auth.uid())
  );

create policy "owner manages documents on own plans" on documents
  for all using (
    plan_id in (select id from plans where user_id = auth.uid())
  ) with check (
    plan_id in (select id from plans where user_id = auth.uid())
  );

create policy "owner manages roles on own documents" on document_party_roles
  for all using (
    document_id in (select d.id from documents d join plans p on p.id = d.plan_id where p.user_id = auth.uid())
  ) with check (
    document_id in (select d.id from documents d join plans p on p.id = d.plan_id where p.user_id = auth.uid())
  );

create policy "owner manages bequests on own documents" on bequests
  for all using (
    document_id in (select d.id from documents d join plans p on p.id = d.plan_id where p.user_id = auth.uid())
  ) with check (
    document_id in (select d.id from documents d join plans p on p.id = d.plan_id where p.user_id = auth.uid())
  );

create policy "owner manages own intake responses" on intake_responses
  for all using (
    plan_id in (select id from plans where user_id = auth.uid())
  ) with check (
    plan_id in (select id from plans where user_id = auth.uid())
  );

create policy "owner views versions of own documents" on document_versions
  for select using (
    document_id in (select d.id from documents d join plans p on p.id = d.plan_id where p.user_id = auth.uid())
  );

create policy "owner views signing events of own documents" on document_signing_events
  for select using (
    document_version_id in (
      select dv.id from document_versions dv
      join documents d on d.id = dv.document_id
      join plans p on p.id = d.plan_id
      where p.user_id = auth.uid()
    )
  );

-- Legal ruleset is non-sensitive reference content: readable by any signed-in
-- user, writable only via the service-role key (the counsel-review pipeline),
-- so no insert/update/delete policy is defined for regular users.
create policy "authenticated users can read jurisdictions" on jurisdictions
  for select using (auth.role() = 'authenticated');

create policy "authenticated users can read approved rules" on document_type_rules
  for select using (auth.role() = 'authenticated' and status = 'approved');

create policy "owner manages own orders" on orders
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
