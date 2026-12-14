begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('zc-preview-gallery','zc-preview-gallery',false,2097152,array['image/jpeg','image/png','image/webp']);
create function public.zc_gallery_can_read(p_name text) returns boolean language sql stable security invoker set search_path='' as $$
select p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}[.]webp$' and exists(
 select 1 from public.zc_portal_updates u join public.zc_portal_projects p on p.id=u.portal_id
 where p.id::text=split_part(p_name,'/',1) and u.id::text=split_part(p_name,'/',2) and p.is_test
 and (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) or
 (u.published and p.published and exists(select 1 from public.zc_portal_members m where m.portal_id=p.id and m.user_id=(select auth.uid()) and m.active)))
);
$$;
create function public.zc_gallery_can_upload(p_name text) returns boolean language sql stable security invoker set search_path='' as $$
select p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}[.]webp$' and exists(
 select 1 from public.zc_portal_updates u join public.zc_portal_projects p on p.id=u.portal_id
 where p.id::text=split_part(p_name,'/',1) and u.id::text=split_part(p_name,'/',2) and p.is_test and not u.published
 and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))
);
$$;
revoke all on function public.zc_gallery_can_read(text),public.zc_gallery_can_upload(text) from public,anon,authenticated;
grant execute on function public.zc_gallery_can_read(text),public.zc_gallery_can_upload(text) to authenticated;
create policy zc_gallery_read on storage.objects for select to authenticated using(bucket_id='zc-preview-gallery' and public.zc_gallery_can_read(name));
create policy zc_gallery_upload on storage.objects for insert to authenticated with check(bucket_id='zc-preview-gallery' and public.zc_gallery_can_upload(name));
create policy zc_gallery_delete_draft on storage.objects for delete to authenticated using(bucket_id='zc-preview-gallery' and public.zc_gallery_can_upload(name));
commit;
