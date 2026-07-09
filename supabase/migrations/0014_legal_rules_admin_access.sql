-- Lets admins manage the legal ruleset (jurisdictions/document_type_rules)
-- from /admin/legal-rules. 0001_init.sql only granted authenticated users
-- read access (jurisdictions: all rows; document_type_rules: approved rows
-- only) — there was no write policy for anyone, admin included, since no
-- admin workflow existed yet to use it.
create policy "admins can manage jurisdictions" on jurisdictions
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

create policy "admins can manage document_type_rules" on document_type_rules
  for all using (private.current_user_is_admin()) with check (private.current_user_is_admin());

-- Admins also need to read draft/retired rules (the existing "authenticated
-- users can read approved rules" policy only covers status = 'approved',
-- which is correct for the generation code path but would hide draft rows
-- from the review screen).
create policy "admins can read all document_type_rules" on document_type_rules
  for select using (private.current_user_is_admin());

-- Reference data, not legal content — the 50 states + DC as jurisdiction
-- rows, so admins can attach rules to a state without first creating it.
-- ON CONFLICT makes this migration safe to apply even if a jurisdiction row
-- already exists for a state_code.
insert into jurisdictions (state_code) values
  ('AL'), ('AK'), ('AZ'), ('AR'), ('CA'), ('CO'), ('CT'), ('DE'), ('DC'), ('FL'),
  ('GA'), ('HI'), ('ID'), ('IL'), ('IN'), ('IA'), ('KS'), ('KY'), ('LA'), ('ME'),
  ('MD'), ('MA'), ('MI'), ('MN'), ('MS'), ('MO'), ('MT'), ('NE'), ('NV'), ('NH'),
  ('NJ'), ('NM'), ('NY'), ('NC'), ('ND'), ('OH'), ('OK'), ('OR'), ('PA'), ('RI'),
  ('SC'), ('SD'), ('TN'), ('TX'), ('UT'), ('VT'), ('VA'), ('WA'), ('WV'), ('WI'),
  ('WY')
on conflict (state_code) do nothing;
