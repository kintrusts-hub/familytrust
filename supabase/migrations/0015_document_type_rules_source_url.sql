-- Optional link to the primary source, alongside the existing
-- rule_source_citation text field — lets a reviewer click through and read
-- the actual statute instead of trusting typed citation text alone. Nullable
-- and additive; existing rows are unaffected.
alter table document_type_rules add column rule_source_url text;
