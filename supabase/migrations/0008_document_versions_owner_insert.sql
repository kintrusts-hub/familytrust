-- document_versions only had a SELECT policy (0001_init.sql) — generateDraft()
-- inserting a new draft version was rejected by RLS with "new row violates
-- row-level security policy for table document_versions" since no INSERT was
-- ever granted to the owning user.
create policy "owner inserts versions of own documents" on document_versions
  for insert with check (
    document_id in (select d.id from documents d join plans p on p.id = d.plan_id where p.user_id = auth.uid())
  );
