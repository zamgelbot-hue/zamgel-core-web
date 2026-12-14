begin;
create schema zc_private;
revoke all on schema zc_private from public, anon, authenticated;

create table public.zc_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  role text not null check (role in ('owner','admin','staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.zc_contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  business text not null default '' check (char_length(business)<=160),
  email text check (char_length(email)<=254),
  phone text check (char_length(phone)<=40),
  language text not null default 'es' check (language in ('es','en')),
  stage text not null default 'prospect' check (stage in ('prospect','qualified','customer','inactive')),
  notes text not null default '' check (char_length(notes)<=5000),
  is_test boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.zc_inquiries (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.zc_contacts(id),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  business text not null default '' check (char_length(business)<=160),
  contact_method text not null check (char_length(btrim(contact_method)) between 1 and 254),
  language text not null default 'es' check (language in ('es','en')),
  source text not null default 'manual' check (source in ('manual','website','referral','other')),
  package_key text check (char_length(package_key)<=100),
  project_reference text check (char_length(project_reference)<=100),
  requested_features text[] not null default '{}' check (cardinality(requested_features)<=20),
  budget_range text check (char_length(budget_range)<=100),
  details text not null check (char_length(btrim(details)) between 1 and 5000),
  status text not null default 'new' check (status in ('new','reviewing','contacted','converted','closed','spam')),
  assigned_to uuid references public.zc_staff(user_id) on delete set null,
  is_test boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.zc_quotes (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.zc_contacts(id),
  inquiry_id uuid references public.zc_inquiries(id),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  scope text not null default '' check (char_length(scope)<=12000),
  amount_cents bigint not null default 0 check (amount_cents between 0 and 100000000),
  currency text not null default 'USD' check (currency='USD'),
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined','expired','cancelled')),
  valid_until date,
  is_test boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.zc_projects (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.zc_contacts(id),
  quote_id uuid unique references public.zc_quotes(id),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description)<=12000),
  status text not null default 'planning' check (status in ('planning','development','review','delivered','on_hold','cancelled')),
  target_date date,
  is_test boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.zc_activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  entity text not null,
  entity_id uuid not null,
  operation text not null check (operation in ('INSERT','UPDATE','DELETE')),
  created_at timestamptz not null default now()
);

create index zc_inquiries_status_idx on public.zc_inquiries(status,created_at desc);
create index zc_inquiries_contact_idx on public.zc_inquiries(contact_id);
create index zc_inquiries_assignee_idx on public.zc_inquiries(assigned_to);
create index zc_contacts_stage_idx on public.zc_contacts(stage,created_at desc);
create index zc_quotes_contact_idx on public.zc_quotes(contact_id);
create index zc_quotes_inquiry_idx on public.zc_quotes(inquiry_id);
create index zc_projects_contact_idx on public.zc_projects(contact_id);
create index zc_activity_entity_idx on public.zc_activity(entity,entity_id,created_at desc);

alter table public.zc_staff enable row level security;
alter table public.zc_contacts enable row level security;
alter table public.zc_inquiries enable row level security;
alter table public.zc_quotes enable row level security;
alter table public.zc_projects enable row level security;
alter table public.zc_activity enable row level security;
revoke all on public.zc_staff, public.zc_contacts, public.zc_inquiries, public.zc_quotes, public.zc_projects, public.zc_activity from public, anon, authenticated;
grant select on public.zc_staff, public.zc_activity to authenticated;
grant select, insert, update on public.zc_contacts, public.zc_inquiries, public.zc_quotes, public.zc_projects to authenticated;

create policy zc_staff_read_self on public.zc_staff for select to authenticated using (user_id=(select auth.uid()) and active);
create policy zc_contacts_read on public.zc_contacts for select to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff')));
create policy zc_contacts_insert on public.zc_contacts for insert to authenticated with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff')));
create policy zc_contacts_update on public.zc_contacts for update to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff'))) with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff')));
create policy zc_inquiries_read on public.zc_inquiries for select to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff')));
create policy zc_inquiries_insert on public.zc_inquiries for insert to authenticated with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff')));
create policy zc_inquiries_update on public.zc_inquiries for update to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff'))) with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin','staff')));
create policy zc_quotes_read on public.zc_quotes for select to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_quotes_insert on public.zc_quotes for insert to authenticated with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_quotes_update on public.zc_quotes for update to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_projects_read on public.zc_projects for select to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_projects_insert on public.zc_projects for insert to authenticated with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_projects_update on public.zc_projects for update to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) with check (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_activity_read on public.zc_activity for select to authenticated using (exists (select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));

create function zc_private.touch_updated_at() returns trigger language plpgsql security invoker set search_path='' as $$begin new.updated_at=now(); return new; end;$$;
revoke all on function zc_private.touch_updated_at() from public, anon, authenticated;
create function zc_private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare entity_key uuid;
begin
  if tg_table_schema <> 'public' or tg_table_name not in ('zc_staff','zc_contacts','zc_inquiries','zc_quotes','zc_projects') then raise exception 'Invalid audit source'; end if;
  if auth.uid() is not null and not exists(select 1 from public.zc_staff where user_id=auth.uid() and active) then raise exception 'Inactive staff'; end if;
  if tg_op='DELETE' then
    entity_key=coalesce((to_jsonb(old)->>'id')::uuid,(to_jsonb(old)->>'user_id')::uuid);
  else
    entity_key=coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(new)->>'user_id')::uuid);
  end if;
  insert into public.zc_activity(actor_id,entity,entity_id,operation) values(auth.uid(),tg_table_name,entity_key,tg_op);
  if tg_op='DELETE' then return old; end if;
  return new;
end;$$;
revoke all on function zc_private.audit_change() from public, anon, authenticated;
create trigger zc_contacts_touch before update on public.zc_contacts for each row execute function zc_private.touch_updated_at();
create trigger zc_inquiries_touch before update on public.zc_inquiries for each row execute function zc_private.touch_updated_at();
create trigger zc_quotes_touch before update on public.zc_quotes for each row execute function zc_private.touch_updated_at();
create trigger zc_projects_touch before update on public.zc_projects for each row execute function zc_private.touch_updated_at();
create trigger zc_staff_audit after insert or update or delete on public.zc_staff for each row execute function zc_private.audit_change();
create trigger zc_contacts_audit after insert or update or delete on public.zc_contacts for each row execute function zc_private.audit_change();
create trigger zc_inquiries_audit after insert or update or delete on public.zc_inquiries for each row execute function zc_private.audit_change();
create trigger zc_quotes_audit after insert or update or delete on public.zc_quotes for each row execute function zc_private.audit_change();
create trigger zc_projects_audit after insert or update or delete on public.zc_projects for each row execute function zc_private.audit_change();
commit;
