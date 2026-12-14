begin;
create policy zc_inquiries_preview_contact on public.zc_inquiries as restrictive for all to authenticated using (true) with check (contact_id is null or exists(select 1 from public.zc_contacts c where c.id=zc_inquiries.contact_id and c.is_test));
create policy zc_quotes_preview_links on public.zc_quotes as restrictive for all to authenticated using (true) with check (exists(select 1 from public.zc_contacts c where c.id=zc_quotes.contact_id and c.is_test) and (inquiry_id is null or exists(select 1 from public.zc_inquiries i where i.id=zc_quotes.inquiry_id and i.is_test and i.contact_id=zc_quotes.contact_id)));
create policy zc_projects_preview_links on public.zc_projects as restrictive for all to authenticated using (true) with check (exists(select 1 from public.zc_contacts c where c.id=zc_projects.contact_id and c.is_test) and (quote_id is null or exists(select 1 from public.zc_quotes q where q.id=zc_projects.quote_id and q.is_test and q.contact_id=zc_projects.contact_id and q.status='accepted')));
grant insert, update on public.zc_quotes, public.zc_projects to authenticated;
commit;
