-- Storage `remove()` needs SELECT as well as DELETE on storage.objects. Admin-only, so the public
-- still can't list the bucket (public files are served by URL without a policy).
create policy "admins read product images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
