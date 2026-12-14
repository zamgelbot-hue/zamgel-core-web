begin;
create table public.zc_module_offers(
 id uuid primary key default gen_random_uuid(),
 portal_id uuid not null references public.zc_portal_projects(id),
 module_key text not null check(module_key ~ '^[a-z][a-z0-9_]{1,39}$'),
 title text not null check(char_length(btrim(title)) between 1 and 120),
 description text not null default '' check(char_length(description)<=2000),
 billing text not null default 'monthly' check(billing in ('monthly','annual','one_time','included')),
 setup_cents bigint not null default 0 check(setup_cents between 0 and 100000000),
 price_cents bigint not null default 0 check(price_cents between 0 and 100000000),
 visible boolean not null default false,
 status text not null default 'available' check(status in ('available','trial','active','suspended')),
 valid_until timestamptz,
 is_test boolean not null default true check(is_test),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(portal_id,module_key),
 check(status<>'trial' or valid_until is not null),
 check(status<>'active' or billing in ('one_time','included') or valid_until is not null),
 check(billing<>'included' or (price_cents=0 and setup_cents=0))
);
create index zc_module_offers_portal_idx on public.zc_module_offers(portal_id);
alter table public.zc_module_offers enable row level security;
revoke all on public.zc_module_offers from public,anon,authenticated;
grant select,insert,update on public.zc_module_offers to authenticated;
create policy zc_module_staff_read on public.zc_module_offers for select to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_module_staff_insert on public.zc_module_offers for insert to authenticated with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and is_test and exists(select 1 from public.zc_portal_projects p where p.id=zc_module_offers.portal_id and p.is_test));
create policy zc_module_staff_update on public.zc_module_offers for update to authenticated using (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check (exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and is_test and exists(select 1 from public.zc_portal_projects p where p.id=zc_module_offers.portal_id and p.is_test));
create policy zc_module_client_read on public.zc_module_offers for select to authenticated using(visible and is_test and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=zc_module_offers.portal_id and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active));
create view public.zc_module_status with(security_invoker=true) as select o.*, case when status in ('trial','active') and valid_until is not null and valid_until<=now() then 'expired' else status end as effective_status, (status in ('trial','active') and (valid_until is null or valid_until>now())) as test_entitled from public.zc_module_offers o;
revoke all on public.zc_module_status from public,anon,authenticated;
grant select on public.zc_module_status to authenticated;
create table public.zc_module_requests(
 id uuid primary key default gen_random_uuid(),
 offer_id uuid not null references public.zc_module_offers(id),
 user_id uuid not null default auth.uid() references auth.users(id),
 kind text not null check(kind in ('trial','purchase')),
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 is_test boolean not null default true check(is_test),
 created_at timestamptz not null default now()
);
create unique index zc_module_one_pending on public.zc_module_requests(offer_id) where status='pending';
alter table public.zc_module_requests enable row level security;
revoke all on public.zc_module_requests from public,anon,authenticated;
grant select,insert on public.zc_module_requests to authenticated;
grant update(status) on public.zc_module_requests to authenticated;
create policy zc_module_request_staff_read on public.zc_module_requests for select to authenticated using(exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_module_request_staff_update on public.zc_module_requests for update to authenticated using(exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check(exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_module_request_client_read on public.zc_module_requests for select to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.zc_module_offers o where o.id=offer_id and o.visible and o.is_test and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=o.portal_id and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active)));
create policy zc_module_request_client_insert on public.zc_module_requests for insert to authenticated with check(user_id=(select auth.uid()) and status='pending' and is_test and exists(select 1 from public.zc_module_status o where o.id=offer_id and o.visible and o.is_test and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=o.portal_id and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active) and o.effective_status in ('available','expired','suspended','trial') and (kind='purchase' or o.effective_status='available')));
create trigger zc_module_offers_touch before update on public.zc_module_offers for each row execute function zc_private.touch_updated_at();
commit;
