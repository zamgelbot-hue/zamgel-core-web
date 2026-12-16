-- Test-only preview persistence. Server must authenticate user identity before calling.
begin;
create table public.zc_module_preview_sessions (
 portal_id uuid not null references public.zc_portal_projects(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete restrict,
 module_key text not null check (module_key in ('catalog','inventory','inquiry_draft')),
 starts_at timestamptz not null,
 ends_at timestamptz not null check (ends_at = starts_at + interval '15 minutes'),
 revoked boolean not null default false,
 is_test boolean not null default true check (is_test),
 primary key (portal_id,user_id,module_key),
 foreign key (portal_id,module_key) references public.zc_module_offers(portal_id,module_key) on delete restrict
);
alter table public.zc_module_preview_sessions enable row level security;
revoke all on public.zc_module_preview_sessions from public, anon, authenticated, service_role;
grant select,insert,update on public.zc_module_preview_sessions to service_role;

create function public.zc_start_module_preview(p_portal uuid,p_user uuid,p_module text)
returns table(starts_at timestamptz,ends_at timestamptz)
language plpgsql security invoker set search_path = '' as $$
declare v_now timestamptz := statement_timestamp();
begin
 if p_module not in ('catalog','inventory','inquiry_draft') or p_module is null then return; end if;
 if not exists (
  select 1 from public.zc_portal_projects p
  join public.zc_portal_members m on m.portal_id=p.id
  join public.zc_module_offers o on o.portal_id=p.id
  where p.id=p_portal and p.is_test and p.published
    and m.user_id=p_user and m.active and o.module_key=p_module and o.visible and o.is_test
 ) then return; end if;
 return query insert into public.zc_module_preview_sessions as s
 (portal_id,user_id,module_key,starts_at,ends_at,revoked,is_test)
 values(p_portal,p_user,p_module,v_now,v_now+interval '15 minutes',false,true)
 on conflict (portal_id,user_id,module_key) do update
 set starts_at=excluded.starts_at,ends_at=excluded.ends_at,revoked=false
 where s.starts_at<=v_now-interval '24 hours'
 returning s.starts_at,s.ends_at;
end;
$$;
revoke all on function public.zc_start_module_preview(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_start_module_preview(uuid,uuid,text) to service_role;

create function public.zc_read_module_preview(p_portal uuid,p_user uuid,p_module text)
returns table(starts_at timestamptz,ends_at timestamptz)
language sql stable security invoker set search_path = '' as $$
 select s.starts_at,s.ends_at
 from public.zc_module_preview_sessions s
 join public.zc_portal_projects p on p.id=s.portal_id
 join public.zc_portal_members m on m.portal_id=s.portal_id and m.user_id=s.user_id
 join public.zc_module_offers o on o.portal_id=s.portal_id and o.module_key=s.module_key
 where s.portal_id=p_portal and s.user_id=p_user and s.module_key=p_module
 and s.is_test and not s.revoked and p.is_test and p.published and m.active and o.visible and o.is_test
 and s.starts_at<=statement_timestamp() and s.ends_at>statement_timestamp()
$$;
revoke all on function public.zc_read_module_preview(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_read_module_preview(uuid,uuid,text) to service_role;
commit;
