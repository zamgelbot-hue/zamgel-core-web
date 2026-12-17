-- Test portals only. Authorization requests are distinct from credential activation.
create table zc_private.bridge_installations(
 portal_id uuid primary key references public.zc_portal_projects(id),
 workspace_id uuid not null unique,
 target_name text not null check(char_length(btrim(target_name)) between 3 and 80),
 registered_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create table zc_private.bridge_provision_requests(
 id uuid primary key,
 portal_id uuid not null references public.zc_portal_projects(id),
 workspace_id uuid not null,
 target_name text not null check(char_length(btrim(target_name)) between 3 and 80),
 requested_by uuid not null,
 reason text not null check(char_length(btrim(reason)) between 5 and 300),
 kind text not null check(kind in ('issue','rotate')),
 expected_issued_at timestamptz,
 expected_revoked boolean,
 state text not null default 'pending' check(state in ('pending','completed','cancelled','expired')),
 created_at timestamptz not null default clock_timestamp(),
 deadline timestamptz not null,
 closed_at timestamptz,
 closed_by uuid,
 close_reason text,
 credential_issued_at timestamptz,
 credential_expires_at timestamptz,
 check((kind='issue' and expected_issued_at is null and expected_revoked is null) or (kind='rotate' and expected_issued_at is not null and expected_revoked is not null)),
 check(deadline>created_at),
 check((state='pending' and closed_at is null) or (state<>'pending' and closed_at is not null)),
 check((state='completed' and credential_issued_at is not null and credential_expires_at>credential_issued_at) or (state<>'completed' and credential_issued_at is null and credential_expires_at is null))
);
create unique index bridge_one_pending_per_portal on zc_private.bridge_provision_requests(portal_id) where state='pending';
create index bridge_provision_history_idx on zc_private.bridge_provision_requests(portal_id,created_at desc);
alter table zc_private.bridge_installations enable row level security;
alter table zc_private.bridge_provision_requests enable row level security;
revoke all on zc_private.bridge_installations,zc_private.bridge_provision_requests from public,anon,authenticated,service_role;

create function zc_private.bridge_provision_admin(p_portal uuid,p_action text,p_request uuid,p_workspace uuid,p_target_name text,p_reason text,p_expected_issued_at timestamptz,p_expected_revoked boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a uuid:=auth.uid();
 c public.zc_bridge_credentials%rowtype;
 i zc_private.bridge_installations%rowtype;
 r zc_private.bridge_provision_requests%rowtype;
 pub boolean;
 t text:=btrim(p_target_name);
 why text:=btrim(p_reason);
 now_at timestamptz;
 h jsonb;
begin
 if a is null or not exists(select 1 from public.zc_staff s where s.user_id=a and s.active and s.role in ('owner','admin')) then return null;end if;
 if p_action is null or p_action not in ('check','request','cancel') then return null;end if;
 -- Serialize approval and finalization per portal; never permit production.
 if p_action='check' then
  select p.published into pub from public.zc_portal_projects p where p.id=p_portal and p.is_test;
 else
  select p.published into pub from public.zc_portal_projects p where p.id=p_portal and p.is_test for update;
 end if;
 if not found then return null;end if;
 select x.* into i from zc_private.bridge_installations x where x.portal_id=p_portal;
 if p_action='request' then
  select x.* into c from public.zc_bridge_credentials x where x.portal_id=p_portal and x.is_test for update;
 else
  select x.* into c from public.zc_bridge_credentials x where x.portal_id=p_portal and x.is_test;
 end if;
 now_at:=clock_timestamp();
 if p_action='request' then
  if not pub or p_request is null or p_workspace is null or t is null or char_length(t) not between 3 and 80 or why is null or char_length(why) not between 5 and 300 then return null;end if;
  select x.* into r from zc_private.bridge_provision_requests x where x.id=p_request;
  if found then
   if r.portal_id<>p_portal or r.requested_by<>a or r.workspace_id<>p_workspace or r.target_name<>t or r.reason<>why or r.expected_issued_at is distinct from p_expected_issued_at or r.expected_revoked is distinct from p_expected_revoked then return null;end if;
  else
   if c.issued_at is distinct from p_expected_issued_at or c.revoked is distinct from p_expected_revoked then return null;end if;
   if i.workspace_id is not null and i.workspace_id<>p_workspace then return null;end if;
   if exists(select 1 from zc_private.bridge_installations x where x.workspace_id=p_workspace and x.portal_id<>p_portal) then return null;end if;
   update zc_private.bridge_provision_requests x set state='expired',closed_at=now_at where x.portal_id=p_portal and x.state='pending' and x.deadline<=now_at;
   if exists(select 1 from zc_private.bridge_provision_requests x where x.portal_id=p_portal and x.state='pending') then return null;end if;
   insert into zc_private.bridge_provision_requests(id,portal_id,workspace_id,target_name,requested_by,reason,kind,expected_issued_at,expected_revoked,created_at,deadline)
   values(p_request,p_portal,p_workspace,t,a,why,case when c.issued_at is null then 'issue' else 'rotate' end,c.issued_at,c.revoked,now_at,now_at+interval '24 hours')
   on conflict(id) do nothing returning * into r;
   if not found then return null;end if;
  end if;
 elsif p_action='cancel' then
  if p_request is null or why is null or char_length(why) not between 5 and 300 then return null;end if;
  select x.* into r from zc_private.bridge_provision_requests x where x.id=p_request and x.portal_id=p_portal for update;
  if not found then return null;end if;
  if r.state='cancelled' then
   if r.closed_by<>a or r.close_reason<>why then return null;end if;
  else
   if r.state<>'pending' or r.deadline<=now_at then return null;end if;
   update zc_private.bridge_provision_requests x set state='cancelled',closed_at=now_at,closed_by=a,close_reason=why where x.id=p_request;
  end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object(
  'id',x.id,'workspace_id',x.workspace_id,'target_name',x.target_name,'requested_by',x.requested_by,'reason',x.reason,'kind',x.kind,
  'state',case when x.state='pending' and x.deadline<=now_at then 'expired' else x.state end,'created_at',x.created_at,'deadline',x.deadline,
  'closed_at',x.closed_at,'closed_by',x.closed_by,'close_reason',x.close_reason,'credential_issued_at',x.credential_issued_at,'credential_expires_at',x.credential_expires_at
 ) order by x.created_at desc,x.id),'[]'::jsonb) into h from (select y.* from zc_private.bridge_provision_requests y where y.portal_id=p_portal order by y.created_at desc,y.id limit 20) x;
 return jsonb_build_object('portal_id',p_portal,'published',pub,'server_now',now_at,'issued_at',c.issued_at,'revoked',c.revoked,
  'installation',case when i.portal_id is null then null else jsonb_build_object('workspace_id',i.workspace_id,'target_name',i.target_name,'registered_at',i.registered_at,'updated_at',i.updated_at) end,'history',h);
end;
$$;
revoke all on function zc_private.bridge_provision_admin(uuid,text,uuid,uuid,text,text,timestamptz,boolean) from public,anon,authenticated,service_role;
grant execute on function zc_private.bridge_provision_admin(uuid,text,uuid,uuid,text,text,timestamptz,boolean) to authenticated;
create function public.zc_bridge_provision_admin(p_portal uuid,p_action text,p_request uuid,p_workspace uuid,p_target_name text,p_reason text,p_expected_issued_at timestamptz,p_expected_revoked boolean)
returns jsonb language sql security invoker set search_path='' as $$ select zc_private.bridge_provision_admin(p_portal,p_action,p_request,p_workspace,p_target_name,p_reason,p_expected_issued_at,p_expected_revoked); $$;
revoke all on function public.zc_bridge_provision_admin(uuid,text,uuid,uuid,text,text,timestamptz,boolean) from public,anon,authenticated,service_role;
grant execute on function public.zc_bridge_provision_admin(uuid,text,uuid,uuid,text,text,timestamptz,boolean) to authenticated;

-- Trusted operator only: accepts a SHA-256 digest, not a plaintext secret.
-- Request metadata does not prove the external target is configured.
create function zc_private.bridge_provision_finalize(p_portal uuid,p_request uuid,p_workspace uuid,p_digest text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r zc_private.bridge_provision_requests%rowtype;
 c public.zc_bridge_credentials%rowtype;
 i zc_private.bridge_installations%rowtype;
 pub boolean;
 now_at timestamptz;
 exp timestamptz;
begin
 if p_portal is null or p_request is null or p_workspace is null or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' then return null;end if;
 select p.published into pub from public.zc_portal_projects p where p.id=p_portal and p.is_test for update;
 if not found or not pub then return null;end if;
 select x.* into r from zc_private.bridge_provision_requests x where x.id=p_request and x.portal_id=p_portal and x.workspace_id=p_workspace for update;
 if not found then return null;end if;
 select x.* into c from public.zc_bridge_credentials x where x.portal_id=p_portal and x.is_test for update;
 if r.state='completed' then
  -- Exact retry only, never restore a revoked or replaced generation.
  if c.issued_at is distinct from r.credential_issued_at or c.secret_digest is distinct from p_digest or c.revoked or c.expires_at<=clock_timestamp() then return null;end if;
  return jsonb_build_object('request_id',r.id,'portal_id',p_portal,'workspace_id',p_workspace,'status','completed','issued_at',r.credential_issued_at,'expires_at',r.credential_expires_at);
 end if;
 now_at:=clock_timestamp();
 if r.state<>'pending' or r.deadline<=now_at or not exists(select 1 from public.zc_staff s where s.user_id=r.requested_by and s.active and s.role in ('owner','admin')) then return null;end if;
 if c.issued_at is distinct from r.expected_issued_at or c.revoked is distinct from r.expected_revoked or c.secret_digest is not distinct from p_digest then return null;end if;
 select x.* into i from zc_private.bridge_installations x where x.portal_id=p_portal;
 if i.workspace_id is not null and i.workspace_id<>p_workspace then return null;end if;
 if exists(select 1 from zc_private.bridge_installations x where x.workspace_id=p_workspace and x.portal_id<>p_portal) then return null;end if;
 -- Installation metadata and credentials update atomically. Unique workspace
 -- constraint also rejects concurrent attempts to link a workspace elsewhere.
 insert into zc_private.bridge_installations as x(portal_id,workspace_id,target_name,registered_at,updated_at)
 values(p_portal,p_workspace,r.target_name,now_at,now_at)
 on conflict(portal_id) do update set target_name=excluded.target_name,updated_at=excluded.updated_at where x.workspace_id=excluded.workspace_id;
 if not found then return null;end if;
 exp:=now_at+interval '7 days';
 insert into public.zc_bridge_credentials as x(portal_id,secret_digest,revoked,is_test,issued_at,expires_at)
 values(p_portal,p_digest,false,true,now_at,exp)
 on conflict(portal_id) do update set secret_digest=excluded.secret_digest,revoked=false,issued_at=excluded.issued_at,expires_at=excluded.expires_at
 where x.is_test and x.issued_at is not distinct from r.expected_issued_at and x.revoked is not distinct from r.expected_revoked;
 if not found then raise exception 'Credential generation changed' using errcode='40001';end if;
 -- Do not erase rate-limit history upon rotation.
 update zc_private.bridge_provision_requests x set state='completed',closed_at=now_at,credential_issued_at=now_at,credential_expires_at=exp where x.id=p_request;
 return jsonb_build_object('request_id',r.id,'portal_id',p_portal,'workspace_id',p_workspace,'status','completed','issued_at',now_at,'expires_at',exp);
end;
$$;
revoke all on function zc_private.bridge_provision_finalize(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant usage on schema zc_private to service_role;
grant execute on function zc_private.bridge_provision_finalize(uuid,uuid,uuid,text) to service_role;
create function public.zc_bridge_provision_finalize(p_portal uuid,p_request uuid,p_workspace uuid,p_digest text)
returns jsonb language sql security invoker set search_path='' as $$ select zc_private.bridge_provision_finalize(p_portal,p_request,p_workspace,p_digest); $$;
revoke all on function public.zc_bridge_provision_finalize(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_bridge_provision_finalize(uuid,uuid,uuid,text) to service_role;
