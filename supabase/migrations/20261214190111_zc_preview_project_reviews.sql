begin;
create table public.zc_review_requests(
 id uuid primary key default gen_random_uuid(),
 update_id uuid not null unique references public.zc_portal_updates(id),
 instructions text not null default '' check(char_length(instructions)<=2000),
 created_at timestamptz not null default now(),
 is_test boolean not null default true check(is_test)
);
create table public.zc_review_decisions(
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique references public.zc_review_requests(id),
 user_id uuid not null default auth.uid() references auth.users(id),
 decision text not null check(decision in ('approved','changes_requested')),
 comment text not null default '' check(char_length(comment)<=4000),
 created_at timestamptz not null default now(),
 check(decision<>'changes_requested' or char_length(btrim(comment))>0)
);
alter table public.zc_review_requests enable row level security;
alter table public.zc_review_decisions enable row level security;
revoke all on public.zc_review_requests,public.zc_review_decisions from public,anon,authenticated;
grant select on public.zc_review_requests,public.zc_review_decisions to authenticated;
grant insert(update_id,instructions) on public.zc_review_requests to authenticated;
grant insert(request_id,decision,comment) on public.zc_review_decisions to authenticated;
create policy zc_review_admin_read on public.zc_review_requests for select to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_review_client_read on public.zc_review_requests for select to authenticated using (exists(select 1 from public.zc_portal_updates u join public.zc_portal_projects p on p.id=u.portal_id join public.zc_portal_members m on m.portal_id=p.id where u.id=zc_review_requests.update_id and u.published and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active));
create policy zc_review_admin_insert on public.zc_review_requests for insert to authenticated with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and exists(select 1 from public.zc_portal_updates u join public.zc_portal_projects p on p.id=u.portal_id where u.id=update_id and u.published and p.is_test));
create policy zc_decision_admin_read on public.zc_review_decisions for select to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_decision_client_read on public.zc_review_decisions for select to authenticated using (exists(select 1 from public.zc_review_requests r join public.zc_portal_updates u on u.id=r.update_id join public.zc_portal_projects p on p.id=u.portal_id join public.zc_portal_members m on m.portal_id=p.id where r.id=request_id and u.published and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active));
create policy zc_decision_client_insert on public.zc_review_decisions for insert to authenticated with check (user_id=(select auth.uid()) and not exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active) and exists(select 1 from public.zc_review_requests r join public.zc_portal_updates u on u.id=r.update_id join public.zc_portal_projects p on p.id=u.portal_id join public.zc_portal_members m on m.portal_id=p.id where r.id=request_id and u.published and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active));
create function zc_private.review_lock_update() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from public.zc_review_requests r where r.update_id=old.id) and (new.title is distinct from old.title or new.body is distinct from old.body or new.portal_id is distinct from old.portal_id) then raise exception 'Review version is immutable' using errcode='22023'; end if;
 return new;
end;$$;
revoke all on function zc_private.review_lock_update() from public,anon,authenticated;
create trigger zc_review_lock_update before update on public.zc_portal_updates for each row execute function zc_private.review_lock_update();
create or replace function public.zc_gallery_can_upload(p_name text) returns boolean language sql stable security invoker set search_path='' as $$
select p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}[.]webp$' and exists(
 select 1 from public.zc_portal_updates u join public.zc_portal_projects p on p.id=u.portal_id
 where p.id::text=split_part(p_name,'/',1) and u.id::text=split_part(p_name,'/',2) and p.is_test and not u.published
 and not exists(select 1 from public.zc_review_requests r where r.update_id=u.id)
 and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))
);$$;
commit;
