begin;
create table public.zc_portal_projects (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null unique references public.zc_projects(id),
 title text not null check(char_length(btrim(title)) between 1 and 200),
 summary text not null default '' check(char_length(summary)<=4000),
 progress integer not null default 0 check(progress between 0 and 100),
 stage text not null default 'planning' check(stage in ('planning','design','development','review','delivered')),
 published boolean not null default false,
 is_test boolean not null default true check(is_test),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.zc_portal_members (
 id uuid primary key default gen_random_uuid(),
 portal_id uuid not null references public.zc_portal_projects(id),
 user_id uuid not null references auth.users(id) on delete cascade,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(portal_id,user_id)
);
create index zc_portal_members_user_idx on public.zc_portal_members(user_id,active);
create table public.zc_portal_updates (
 id uuid primary key default gen_random_uuid(),
 portal_id uuid not null references public.zc_portal_projects(id),
 title text not null check(char_length(btrim(title)) between 1 and 200),
 body text not null default '' check(char_length(body)<=4000),
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index zc_portal_updates_portal_idx on public.zc_portal_updates(portal_id,created_at desc);
alter table public.zc_portal_projects enable row level security;
revoke all on public.zc_portal_projects from public,anon,authenticated;
grant select,insert,update on public.zc_portal_projects to authenticated;
create policy zc_portal_projects_staff_read on public.zc_portal_projects for select to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
alter table public.zc_portal_members enable row level security;
revoke all on public.zc_portal_members from public,anon,authenticated;
grant select,insert,update on public.zc_portal_members to authenticated;
create policy zc_portal_members_staff_read on public.zc_portal_members for select to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
alter table public.zc_portal_updates enable row level security;
revoke all on public.zc_portal_updates from public,anon,authenticated;
grant select,insert,update on public.zc_portal_updates to authenticated;
create policy zc_portal_updates_staff_read on public.zc_portal_updates for select to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_portal_projects_staff_insert on public.zc_portal_projects for insert to authenticated with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and is_test and exists(select 1 from public.zc_projects p where p.id=zc_portal_projects.project_id and p.is_test));
create policy zc_portal_projects_staff_update on public.zc_portal_projects for update to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and is_test and exists(select 1 from public.zc_projects p where p.id=zc_portal_projects.project_id and p.is_test));
create policy zc_portal_members_staff_insert on public.zc_portal_members for insert to authenticated with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_portal_members_staff_update on public.zc_portal_members for update to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_portal_updates_staff_insert on public.zc_portal_updates for insert to authenticated with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_portal_updates_staff_update on public.zc_portal_updates for update to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_portal_members_self on public.zc_portal_members for select to authenticated using(user_id=(select auth.uid()) and active);
create policy zc_portal_projects_client on public.zc_portal_projects for select to authenticated using(published and is_test and exists(select 1 from public.zc_portal_members m where m.portal_id=zc_portal_projects.id and m.user_id=(select auth.uid()) and m.active));
create policy zc_portal_updates_client on public.zc_portal_updates for select to authenticated using(published and exists(select 1 from public.zc_portal_projects p where p.id=zc_portal_updates.portal_id and p.published and p.is_test and exists(select 1 from public.zc_portal_members m where m.portal_id=p.id and m.user_id=(select auth.uid()) and m.active)));
create trigger zc_portal_projects_touch before update on public.zc_portal_projects for each row execute function zc_private.touch_updated_at();
create trigger zc_portal_updates_touch before update on public.zc_portal_updates for each row execute function zc_private.touch_updated_at();
create or replace function zc_private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare entity_key uuid;
begin
 if tg_table_schema <> 'public' or tg_table_name not in ('zc_staff','zc_contacts','zc_inquiries','zc_quotes','zc_projects','zc_finance','zc_services','zc_portal_projects','zc_portal_members','zc_portal_updates') then raise exception 'Invalid audit source'; end if;
 if auth.uid() is not null and not exists(select 1 from public.zc_staff where user_id=auth.uid() and active) then raise exception 'Inactive staff'; end if;
 if tg_op='DELETE' then entity_key=coalesce((to_jsonb(old)->>'id')::uuid,(to_jsonb(old)->>'user_id')::uuid);
 else entity_key=coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(new)->>'user_id')::uuid); end if;
 insert into public.zc_activity(actor_id,entity,entity_id,operation) values(auth.uid(),tg_table_name,entity_key,tg_op);
 if tg_op='DELETE' then return old; end if; return new;
end;$$;
revoke all on function zc_private.audit_change() from public,anon,authenticated;
create trigger zc_portal_projects_audit after insert or update on public.zc_portal_projects for each row execute function zc_private.audit_change();
create trigger zc_portal_members_audit after insert or update on public.zc_portal_members for each row execute function zc_private.audit_change();
create trigger zc_portal_updates_audit after insert or update on public.zc_portal_updates for each row execute function zc_private.audit_change();
commit;
