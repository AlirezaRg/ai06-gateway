-- Storage buckets for user-uploaded files, each private with RLS scoped
-- to the authenticated user's own folder (path prefix = auth.uid()).

insert into storage.buckets (id, name, public)
values
  ('ejari-documents', 'ejari-documents', false),
  ('maintenance-photos', 'maintenance-photos', false),
  ('tenancy-contracts', 'tenancy-contracts', false)
on conflict (id) do nothing;

-- ejari-documents
create policy "ejari_docs_select_own"
  on storage.objects for select
  using (bucket_id = 'ejari-documents' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "ejari_docs_insert_own"
  on storage.objects for insert
  with check (bucket_id = 'ejari-documents' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "ejari_docs_delete_own"
  on storage.objects for delete
  using (bucket_id = 'ejari-documents' and auth.uid()::text = (storage.foldername(name))[1]);

-- maintenance-photos
create policy "maintenance_photos_select_own"
  on storage.objects for select
  using (bucket_id = 'maintenance-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "maintenance_photos_insert_own"
  on storage.objects for insert
  with check (bucket_id = 'maintenance-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "maintenance_photos_delete_own"
  on storage.objects for delete
  using (bucket_id = 'maintenance-photos' and auth.uid()::text = (storage.foldername(name))[1]);

-- tenancy-contracts
create policy "contracts_select_own"
  on storage.objects for select
  using (bucket_id = 'tenancy-contracts' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "contracts_insert_own"
  on storage.objects for insert
  with check (bucket_id = 'tenancy-contracts' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "contracts_delete_own"
  on storage.objects for delete
  using (bucket_id = 'tenancy-contracts' and auth.uid()::text = (storage.foldername(name))[1]);
