begin;
create table public.zc_services (
 id uuid primary key default gen_random_uuid(),
 project_id uuid references public.zc_projects(id),
 kind text not null check(kind in ('domain','hosting','maintenance','software','other')),
 title text not null check(char_length(btrim(title)) between 1 and 200),
 provider text not null default '' check(char_length(provider)<=160),
 reference_url text check(char_length(reference_url)<=500 and reference_url ~ '^https://[^[:space:]]+$'),
 cost_cents bigint not null default 0 check(cost_cents between 0 and 100000000),
 renewal_cents bigint check(renewal_cents between 0 and 100000000),
 cycle text not null default 'annual' check(cycle in ('monthly','annual','biennial','one_time','custom')),
 purchased_on date,
 renews_on date,
 auto_renew boolean not null default false,
 status text not null default 'active' check(status in ('active','paused','cancelled')),
 notes text not null default '' check(char_length(notes)<=2000),
 is_test boolean not null default true check(is_test),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(purchased_on is null or renews_on is null or renews_on>=purchased_on)
);
create index zc_services_project_idx on public.zc_services(project_id);
create index zc_services_renewal_idx on public.zc_services(status,renews_on);
alter table public.zc_services enable row level security;
revoke all on public.zc_services from public,anon,authenticated;
grant select,insert,update on public.zc_services to authenticated;
create policy zc_services_read on public.zc_services for select to authenticated using(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_services_insert on public.zc_services for insert to authenticated with check(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and (project_id is null or exists(select 1 from public.zc_projects p where p.id=zc_services.project_id and p.is_test)));
create policy zc_services_update on public.zc_services for update to authenticated using(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and (project_id is null or exists(select 1 from public.zc_projects p where p.id=zc_services.project_id and p.is_test)));
create trigger zc_services_touch before update on public.zc_services for each row execute function zc_private.touch_updated_at();
create or replace function zc_private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare entity_key uuid;
begin
 if tg_table_schema <> 'public' or tg_table_name not in ('zc_staff','zc_contacts','zc_inquiries','zc_quotes','zc_projects','zc_finance','zc_services') then raise exception 'Invalid audit source'; end if;
 if auth.uid() is not null and not exists(select 1 from public.zc_staff where user_id=auth.uid() and active) then raise exception 'Inactive staff'; end if;
 if tg_op='DELETE' then entity_key=coalesce((to_jsonb(old)->>'id')::uuid,(to_jsonb(old)->>'user_id')::uuid);
 else entity_key=coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(new)->>'user_id')::uuid); end if;
 insert into public.zc_activity(actor_id,entity,entity_id,operation) values(auth.uid(),tg_table_name,entity_key,tg_op);
 if tg_op='DELETE' then return old; end if; return new;
end;$$;
revoke all on function zc_private.audit_change() from public,anon,authenticated;
create trigger zc_services_audit after insert or update on public.zc_services for each row execute function zc_private.audit_change();
commit;
