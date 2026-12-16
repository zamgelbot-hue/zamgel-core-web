-- Preview only. No credentials or existing commercial rows are changed.
-- Apply as a reviewed migration to the Zamgel Core test database.
begin;
create table public.zc_bridge_credentials (
 portal_id uuid primary key references public.zc_portal_projects(id) on delete restrict,
 secret_digest text not null check (secret_digest ~ '^[a-f0-9]{64}$'),
 revoked boolean not null default false,
 is_test boolean not null default true check (is_test),
 issued_at timestamptz not null default now(),
 expires_at timestamptz not null check (expires_at > issued_at)
);
alter table public.zc_bridge_credentials enable row level security;
revoke all on table public.zc_bridge_credentials from public, anon, authenticated, service_role;
grant select, insert, update on table public.zc_bridge_credentials to service_role;
commit;
