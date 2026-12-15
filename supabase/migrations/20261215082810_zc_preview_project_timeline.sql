begin;
alter table public.zc_portal_updates add column work_date date;
update public.zc_portal_updates set work_date=(created_at at time zone 'America/Chicago')::date where work_date is null;
alter table public.zc_portal_updates alter column work_date set default ((now() at time zone 'America/Chicago')::date), alter column work_date set not null;
alter table public.zc_portal_updates add column category text not null default 'general' check(category in ('general','design','feature','content','testing','fix','delivery')),
 add column highlights text not null default '' check(char_length(highlights)<=2000),
 add column next_step text not null default '' check(char_length(next_step)<=600);
create index zc_timeline_order on public.zc_portal_updates(portal_id,work_date desc,created_at desc,id desc);
create or replace function zc_private.review_lock_update() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from public.zc_review_requests r where r.update_id=old.id) and (new.title is distinct from old.title or new.body is distinct from old.body or new.portal_id is distinct from old.portal_id or new.work_date is distinct from old.work_date or new.category is distinct from old.category or new.highlights is distinct from old.highlights or new.next_step is distinct from old.next_step) then raise exception 'Review version is immutable' using errcode='22023'; end if;
 return new;
end;$$;
create table public.zc_project_worklog(
 id uuid primary key default gen_random_uuid(),
 portal_id uuid not null references public.zc_portal_projects(id),
 work_date date not null default ((now() at time zone 'America/Chicago')::date),
 body text not null check(char_length(trim(body)) between 1 and 4000),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 is_test boolean not null default true check(is_test)
);
create index zc_worklog_order on public.zc_project_worklog(portal_id,work_date desc,created_at desc,id desc);
alter table public.zc_project_worklog enable row level security;
revoke all on public.zc_project_worklog from public,anon,authenticated;
grant select on public.zc_project_worklog to authenticated;
grant insert(portal_id,work_date,body) on public.zc_project_worklog to authenticated;
create policy zc_worklog_staff_read on public.zc_project_worklog for select to authenticated using(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_worklog_staff_insert on public.zc_project_worklog for insert to authenticated with check(is_test and created_by=(select auth.uid()) and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and exists(select 1 from public.zc_portal_projects p where p.id=portal_id and p.is_test));
commit;
