begin;
create policy zc_contacts_preview_test_only on public.zc_contacts as restrictive for all to authenticated using (is_test = true) with check (is_test = true);
create policy zc_inquiries_preview_test_only on public.zc_inquiries as restrictive for all to authenticated using (is_test = true) with check (is_test = true);
create policy zc_quotes_preview_test_only on public.zc_quotes as restrictive for all to authenticated using (is_test = true) with check (is_test = true);
create policy zc_projects_preview_test_only on public.zc_projects as restrictive for all to authenticated using (is_test = true) with check (is_test = true);
revoke insert, update on public.zc_quotes, public.zc_projects from authenticated;
commit;
