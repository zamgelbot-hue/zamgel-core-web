-- Pilot-only bridge administration. Never exposes the digest or secret.
create table zc_private.bridge_revocations(
 id uuid primary key,
 portal_id uuid not null references public.zc_portal_projects(id),
 actor_id uuid not null,
 issued_at timestamptz not null,
 reason text not null check(char_length(btrim(reason)) between 5 and 300),
 created_at timestamptz not null default clock_timestamp()
);
create index bridge_revocations_portal_created_idx on zc_private.bridge_revocations(portal_id,created_at desc);
alter table zc_private.bridge_revocations enable row level security;
revoke all on table zc_private.bridge_revocations from public,anon,authenticated,service_role;

create function zc_private.bridge_admin(p_portal uuid,p_action text,p_operation uuid,p_reason text,p_expected_issued_at timestamptz)
returns table(portal_id uuid,status text,published boolean,issued_at timestamptz,expires_at timestamptz,server_now timestamptz,last_window_at timestamptz,last_window_reads integer,history jsonb)
language plpgsql security definer set search_path='' as $$
declare
 v_actor uuid:=auth.uid();
 v_credential public.zc_bridge_credentials%rowtype;
 v_reason text:=btrim(p_reason);
 v_event zc_private.bridge_revocations%rowtype;
 v_has_credential boolean;
begin
 if v_actor is null or not exists(select 1 from public.zc_staff s where s.user_id=v_actor and s.active and s.role in ('owner','admin')) then return; end if;
 if p_action is null or p_action not in ('check','revoke') then return; end if;
 select p.published into published from public.zc_portal_projects p where p.id=p_portal and p.is_test;
 if not found then return; end if;
 if p_action='revoke' then
  if p_operation is null or p_expected_issued_at is null or v_reason is null or char_length(v_reason) not between 5 and 300 then return;end if;
  select c.* into v_credential from public.zc_bridge_credentials c where c.portal_id=p_portal and c.is_test for update;
  if not found or v_credential.issued_at is distinct from p_expected_issued_at then return;end if;
  v_has_credential:=true;
  select e.* into v_event from zc_private.bridge_revocations e where e.id=p_operation;
  if found then
   if v_event.portal_id<>p_portal or v_event.actor_id<>v_actor or v_event.issued_at<>p_expected_issued_at or v_event.reason<>v_reason or not v_credential.revoked then return; end if;
  else
   if v_credential.revoked or v_credential.expires_at<=clock_timestamp() then return;end if;
   insert into zc_private.bridge_revocations(id,portal_id,actor_id,issued_at,reason)
    values(p_operation,p_portal,v_actor,v_credential.issued_at,v_reason) on conflict(id) do nothing returning * into v_event;
   if not found then return;end if;
   update public.zc_bridge_credentials c set revoked=true where c.portal_id=p_portal and c.is_test and c.issued_at=p_expected_issued_at and not c.revoked returning c.* into v_credential;
   if not found then raise exception 'Revocation not confirmed' using errcode='40001';end if;
  end if;
 else
  select c.* into v_credential from public.zc_bridge_credentials c where c.portal_id=p_portal and c.is_test;
  v_has_credential:=found;
 end if;
 portal_id:=p_portal;server_now:=clock_timestamp();
 if not v_has_credential then
  status:='unissued';issued_at:=null;expires_at:=null;
 else
  issued_at:=v_credential.issued_at;expires_at:=v_credential.expires_at;
  status:=case when v_credential.revoked then 'revoked' when v_credential.expires_at<=server_now then 'expired' else 'active' end;
  select w.window_start,w.hits into last_window_at,last_window_reads from zc_private.bridge_read_windows w where w.portal_id=p_portal;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'actor_id',e.actor_id,'actor',coalesce(s.display_name,'Administrador'),'issued_at',e.issued_at,'reason',e.reason,'created_at',e.created_at) order by e.created_at desc,e.id),'[]'::jsonb)
 into history from (select x.* from zc_private.bridge_revocations x where x.portal_id=p_portal order by x.created_at desc,x.id limit 20) e left join public.zc_staff s on s.user_id=e.actor_id;
 return next;
end;
$$;
revoke all on function zc_private.bridge_admin(uuid,text,uuid,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function zc_private.bridge_admin(uuid,text,uuid,text,timestamptz) to authenticated;
create function public.zc_bridge_admin(p_portal uuid,p_action text,p_operation uuid,p_reason text,p_expected_issued_at timestamptz)
returns table(portal_id uuid,status text,published boolean,issued_at timestamptz,expires_at timestamptz,server_now timestamptz,last_window_at timestamptz,last_window_reads integer,history jsonb)
language sql security invoker set search_path='' as $$ select * from zc_private.bridge_admin(p_portal,p_action,p_operation,p_reason,p_expected_issued_at); $$;
revoke all on function public.zc_bridge_admin(uuid,text,uuid,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.zc_bridge_admin(uuid,text,uuid,text,timestamptz) to authenticated;
