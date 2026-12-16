-- Test-only preview exceptions. Base quota never resets. Up to 2 explicitly granted
-- courtesy sessions, one unused grant at a time. All events are append-only.
create table zc_private.module_preview_events (
 id uuid primary key,
 offer_id uuid not null references public.zc_module_offers(id),
 actor_id uuid not null,
 event text not null check(event in ('grant','consume','revoke')),
 reason text not null check(char_length(reason) between 1 and 300),
 grant_id uuid references zc_private.module_preview_events(id),
 session_start timestamptz,
 created_at timestamptz not null default clock_timestamp(),
 check((event='grant' and grant_id is null and session_start is null)
    or (event='consume' and grant_id is not null and session_start is not null)
    or (event='revoke' and grant_id is null and session_start is not null))
);
create unique index module_preview_one_consumption on zc_private.module_preview_events(grant_id) where event='consume';
create index module_preview_events_offer on zc_private.module_preview_events(offer_id,created_at);
alter table zc_private.module_preview_events enable row level security;
revoke all on table zc_private.module_preview_events from public,anon,authenticated,service_role;

create function zc_private.preview_admin(p_offer uuid,p_action text,p_operation uuid,p_reason text,p_expected_start timestamptz)
returns table(base_used integer,courtesy_granted integer,courtesy_used integer,courtesy_available integer,active_session_start timestamptz,history jsonb)
language plpgsql security definer set search_path='' as $$
declare
 v_actor uuid:=auth.uid();
 v_offer public.zc_module_offers%rowtype;
 v_session public.zc_module_preview_sessions%rowtype;
 v_event zc_private.module_preview_events%rowtype;
 v_reason text:=btrim(p_reason);
 v_now timestamptz;
begin
 if v_actor is null or not exists(select 1 from public.zc_staff s where s.user_id=v_actor and s.active and s.role in ('owner','admin')) then return; end if;
 if p_action is null or p_action not in ('check','grant','revoke') then return; end if;
 select o.* into v_offer from public.zc_module_offers o join public.zc_portal_projects p on p.id=o.portal_id
 where o.id=p_offer and o.is_test and p.is_test and o.module_key in ('catalog','inventory','inquiry_draft') for update of o;
 if not found then return; end if;
 select s.* into v_session from public.zc_module_preview_sessions s where s.portal_id=v_offer.portal_id and s.module_key=v_offer.module_key for update;
 v_now:=clock_timestamp();
 base_used:=coalesce(v_session.activation_count,0);
 select count(*) filter(where e.event='grant')::integer,count(*) filter(where e.event='consume')::integer
 into courtesy_granted,courtesy_used from zc_private.module_preview_events e where e.offer_id=p_offer;
 courtesy_available:=courtesy_granted-courtesy_used;
 active_session_start:=case when v_session.is_test and not v_session.revoked and v_session.starts_at<=v_now and v_session.ends_at>v_now then v_session.starts_at end;
 if p_action<>'check' then
  if p_operation is null or v_reason is null or char_length(v_reason) not between 5 and 300 then return; end if;
  select e.* into v_event from zc_private.module_preview_events e where e.id=p_operation;
  if found then
   if v_event.offer_id<>p_offer or v_event.actor_id<>v_actor or v_event.event<>p_action or v_event.reason<>v_reason
      or (p_action='revoke' and v_event.session_start is distinct from p_expected_start) then return; end if;
   -- Same operation ID: return current state; do not repeat side effects.
  elsif p_action='grant' then
   if base_used<>3 or courtesy_granted>=2 or courtesy_available<>0 or not v_offer.visible
    or not exists(select 1 from public.zc_portal_projects p where p.id=v_offer.portal_id and p.published and p.is_test)
    or not (v_offer.status='available' or (v_offer.status in ('trial','active') and v_offer.valid_until is not null and v_offer.valid_until<=v_now)) then return; end if;
   insert into zc_private.module_preview_events(id,offer_id,actor_id,event,reason)
   values(p_operation,p_offer,v_actor,'grant',v_reason);
   courtesy_granted:=courtesy_granted+1; courtesy_available:=1;
  else
   if active_session_start is null or p_expected_start is distinct from active_session_start then return; end if;
   update public.zc_module_preview_sessions s set revoked=true where s.portal_id=v_offer.portal_id and s.module_key=v_offer.module_key and s.starts_at=p_expected_start and s.is_test and not s.revoked;
   if not found then return; end if;
   insert into zc_private.module_preview_events(id,offer_id,actor_id,event,reason,session_start)
   values(p_operation,p_offer,v_actor,'revoke',v_reason,p_expected_start);
   active_session_start:=null;
  end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',h.id,'event',h.event,'reason',h.reason,'actor_id',h.actor_id,'actor',h.actor,'created_at',h.created_at,'session_start',h.session_start) order by h.created_at desc),'[]'::jsonb)
 into history from (select e.*,coalesce(s.display_name,case when e.event='consume' then 'Cliente' else 'Administrador' end) actor
 from zc_private.module_preview_events e left join public.zc_staff s on s.user_id=e.actor_id
 where e.offer_id=p_offer order by e.created_at desc limit 20) h;
 return next;
end;
$$;
revoke all on function zc_private.preview_admin(uuid,text,uuid,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function zc_private.preview_admin(uuid,text,uuid,text,timestamptz) to authenticated;
create function public.zc_preview_admin(p_offer uuid,p_action text,p_operation uuid,p_reason text,p_expected_start timestamptz)
returns table(base_used integer,courtesy_granted integer,courtesy_used integer,courtesy_available integer,active_session_start timestamptz,history jsonb)
language sql security invoker set search_path='' as $$ select * from zc_private.preview_admin(p_offer,p_action,p_operation,p_reason,p_expected_start); $$;
revoke all on function public.zc_preview_admin(uuid,text,uuid,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.zc_preview_admin(uuid,text,uuid,text,timestamptz) to authenticated;

-- V2 adds courtesy availability without changing existing RPC contracts.
create function zc_private.client_module_preview_v2(p_portal uuid,p_module text,p_action text)
returns table(state text,starts_at timestamptz,ends_at timestamptz,server_now timestamptz,preview_used integer,next_preview_at timestamptz,courtesy_available integer,courtesy_used integer)
language plpgsql security definer set search_path='' as $$
declare
 v_user uuid:=auth.uid();
 v_offer public.zc_module_offers%rowtype;
 v_session public.zc_module_preview_sessions%rowtype;
 v_grant uuid;
 v_now timestamptz;
 v_base record;
begin
 if v_user is null or p_module is null or p_module not in ('catalog','inventory','inquiry_draft') or p_action is null or p_action not in ('check','start') then return; end if;
 select o.* into v_offer from public.zc_module_offers o
 join public.zc_portal_projects p on p.id=o.portal_id
 join public.zc_portal_members m on m.portal_id=p.id
 where p.id=p_portal and p.is_test and p.published and m.user_id=v_user and m.active
 and o.module_key=p_module and o.visible and o.is_test
 and (o.status='available' or (o.status in ('trial','active') and o.valid_until<=clock_timestamp()))
 and not exists(select 1 from public.zc_staff s where s.user_id=v_user and s.active) for update of o;
 if not found then return; end if;
 select s.* into v_session from public.zc_module_preview_sessions s where s.portal_id=p_portal and s.module_key=p_module for update;
 v_now:=clock_timestamp();
 preview_used:=coalesce(v_session.activation_count,0);
 select count(*)::integer into courtesy_used from zc_private.module_preview_events e where e.offer_id=v_offer.id and e.event='consume';
 select g.id into v_grant from zc_private.module_preview_events g where g.offer_id=v_offer.id and g.event='grant'
 and not exists(select 1 from zc_private.module_preview_events c where c.grant_id=g.id and c.event='consume')
 order by g.created_at limit 1;
 courtesy_available:=case when v_grant is null then 0 else 1 end;
 if preview_used<3 then
  select * into v_base from zc_private.client_module_preview(p_portal,p_module,p_action);
  if not found then return; end if;
  state:=v_base.state;starts_at:=v_base.starts_at;ends_at:=v_base.ends_at;server_now:=v_base.server_now;
  preview_used:=v_base.preview_used;next_preview_at:=v_base.next_preview_at;
  return next; return;
 end if;
 -- An existing third/courtesy session can be recovered by its owner, never another member.
 if v_session.user_id=v_user and v_session.is_test and not v_session.revoked and v_session.starts_at<=v_now and v_session.ends_at>v_now then
  state:='active';starts_at:=v_session.starts_at;ends_at:=v_session.ends_at;
 elsif courtesy_available=0 then state:='exhausted';
 elsif v_session.starts_at+interval '24 hours'>v_now then state:='cooldown';
 elsif p_action='start' then
  update public.zc_module_preview_sessions s set user_id=v_user,starts_at=v_now,ends_at=v_now+interval '15 minutes',revoked=false
  where s.portal_id=p_portal and s.module_key=p_module and s.is_test and s.activation_count=3 and s.starts_at<=v_now-interval '24 hours'
  returning s.starts_at,s.ends_at into starts_at,ends_at;
  if not found then return; end if;
  insert into zc_private.module_preview_events(id,offer_id,actor_id,event,reason,grant_id,session_start)
  values(gen_random_uuid(),v_offer.id,v_user,'consume','Vista previa de cortesía utilizada',v_grant,starts_at);
  courtesy_available:=0;courtesy_used:=courtesy_used+1;state:='active';
 else state:='ready';
 end if;
 if courtesy_available=1 and state='cooldown' then next_preview_at:=v_session.starts_at+interval '24 hours'; end if;
 server_now:=clock_timestamp();
 return next;
end;
$$;
revoke all on function zc_private.client_module_preview_v2(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function zc_private.client_module_preview_v2(uuid,text,text) to authenticated;
create function public.zc_client_module_preview_v2(p_portal uuid,p_module text,p_action text)
returns table(state text,starts_at timestamptz,ends_at timestamptz,server_now timestamptz,preview_used integer,next_preview_at timestamptz,courtesy_available integer,courtesy_used integer)
language sql security invoker set search_path='' as $$ select * from zc_private.client_module_preview_v2(p_portal,p_module,p_action); $$;
revoke all on function public.zc_client_module_preview_v2(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_client_module_preview_v2(uuid,text,text) to authenticated;

create function zc_private.module_usage_v2(p_portal uuid)
returns table(offer_id uuid,preview_supported boolean,preview_used integer,preview_remaining integer,next_preview_at timestamptz,trial_used boolean,expiring_soon boolean,courtesy_available integer,courtesy_used integer)
language sql stable security definer set search_path='' as $$
 select u.offer_id,u.preview_supported,u.preview_used,u.preview_remaining,
 case when c.pending>0 and s.activation_count=3 then s.starts_at+interval '24 hours' else u.next_preview_at end,
 u.trial_used,u.expiring_soon,c.pending,c.used
 from zc_private.module_usage(p_portal) u
 join public.zc_module_offers o on o.id=u.offer_id
 left join public.zc_module_preview_sessions s on s.portal_id=o.portal_id and s.module_key=o.module_key
 cross join lateral (select (count(*) filter(where e.event='grant')-count(*) filter(where e.event='consume'))::integer pending,
 count(*) filter(where e.event='consume')::integer used from zc_private.module_preview_events e where e.offer_id=u.offer_id) c;
$$;
revoke all on function zc_private.module_usage_v2(uuid) from public,anon,authenticated,service_role;
grant execute on function zc_private.module_usage_v2(uuid) to authenticated;
create function public.zc_module_usage_v2(p_portal uuid)
returns table(offer_id uuid,preview_supported boolean,preview_used integer,preview_remaining integer,next_preview_at timestamptz,trial_used boolean,expiring_soon boolean,courtesy_available integer,courtesy_used integer)
language sql stable security invoker set search_path='' as $$ select * from zc_private.module_usage_v2(p_portal); $$;
revoke all on function public.zc_module_usage_v2(uuid) from public,anon,authenticated,service_role;
grant execute on function public.zc_module_usage_v2(uuid) to authenticated;
