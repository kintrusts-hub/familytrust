-- Reference/research notes per (state, document type) — narrative content
-- and links (e.g. "AL requires an elective share for spouses, 5-year probate
-- filing deadline, see alabar.org/...") that isn't consumed by document
-- generation (see lib/legalRules.ts — only document_type_rules' structured
-- fields are), just a working-notes layer for whoever fills out those
-- structured fields. One row per (jurisdiction, document_type) — edited in
-- place rather than versioned/approved like document_type_rules, since this
-- is reference material, not something that changes generated PDFs.
create table state_research_notes (
  id uuid primary key default gen_random_uuid(),
  jurisdiction_id uuid not null references jurisdictions(id) on delete cascade,
  document_type text not null,
  notes text not null,
  links jsonb not null default '[]'::jsonb,
  created_by text,
  created_at timestamptz not null default now(),
  updated_by text,
  updated_at timestamptz not null default now(),
  unique (jurisdiction_id, document_type)
);

alter table state_research_notes enable row level security;

create policy "admins can manage state_research_notes" on state_research_notes
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());
