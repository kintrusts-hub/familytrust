-- Encrypted-at-rest document storage (WILLS_REQUIREMENTS.md §8). Supabase
-- Storage encrypts objects at rest by default; access control here is what
-- actually enforces "a user can only reach their own documents."
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- Objects are stored at `${user_id}/${document_id}/${document_code}.pdf` —
-- the path prefix is the access-control boundary.
create policy "users manage objects under their own user id folder"
  on storage.objects for all
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
