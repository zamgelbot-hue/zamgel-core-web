-- Passive, generation-specific observations; no active health probes.
alter table zc_private.bridge_read_windows
 add column last_success_at timestamptz,
 add column last_issued_at timestamptz,
 add column last_catalog boolean,
 add column last_inventory boolean,
 add column last_inquiry boolean,
 add column last_lease_until timestamptz,
 add constraint bridge_observation_complete check(
  (last_success_at is null and last_issued_at is null and last_catalog is null and last_inventory is null and last_inquiry is null and last_lease_until is null)
  or (last_success_at is not null and last_issued_at is not null and last_catalog is not null and last_inventory is not null and last_inquiry is not null and last_lease_until is not null and last_lease_until>=last_success_at)
 );
-- Shared entitlement computation: exactly the previous transport policy.
create function zc_private.bridge_entitlements(p_portal uuid,p_now timestamptz)
returns table(catalog boolean,inventory boolean,inquiry_draft boolean,earliest_until timestamptz)
language sql stable security invoker set search_path='' as $$
 with eligible as (
 select o.module_key,o.valid_until from public.zc_module_offers o
 where o.portal_id=p_portal and o.is_test and o.visible and o.status in ('trial','active')
 and (o.valid_until>p_now or (o.status='active' and o.valid_until is null and o.billing in ('included','one_time')))
 and o.module_key in ('catalog','inventory','inquiry_draft')
 ), flags as (
 select coalesce(bool_or(module_key='catalog'),false) c,coalesce(bool_or(module_key='inventory'),false) i,
 coalesce(bool_or(module_key='inquiry_draft'),false) q,min(valid_until) u from eligible
 )
 select c,c and i,c and q,u from flags;
$$;
revoke all on function zc_private.bridge_entitlements(uuid,timestamptz) from public,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION zc_private.bridge_capability(p_portal uuid, p_secret text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 v_credential public.zc_bridge_credentials%rowtype;
 v_now timestamptz;
 v_window timestamptz;
 v_hits integer;
 v_catalog boolean:=false;
 v_inventory boolean:=false;
 v_inquiry boolean:=false;
 v_until timestamptz;
 v_lease timestamptz;
begin
 if p_portal is null or p_secret is null or p_secret !~ '^[0-9a-f]{64}$' then return null; end if;
 select c.* into v_credential from public.zc_bridge_credentials c
 join public.zc_portal_projects p on p.id=c.portal_id
 where c.portal_id=p_portal and c.is_test and not c.revoked and c.expires_at>clock_timestamp()
 and p.is_test and p.published and c.secret_digest=encode(sha256(convert_to(p_secret,'UTF8')),'hex')
 for share of c,p;
 if not found then return null; end if;
 v_now:=clock_timestamp();
 v_window:=date_trunc('minute',v_now);
 insert into zc_private.bridge_read_windows as w(portal_id,window_start,hits) values(p_portal,v_window,1)
 on conflict(portal_id) do update set window_start=excluded.window_start,hits=case when w.window_start=excluded.window_start then w.hits+1 else 1 end
 where w.window_start<excluded.window_start or (w.window_start=excluded.window_start and w.hits<60)
 returning hits into v_hits;
 if not found then return null; end if;
 v_now:=clock_timestamp();
 if v_credential.expires_at<=v_now then return null;end if;
 v_lease:=least(v_now+interval '10 seconds',v_credential.expires_at);
 select e.catalog,e.inventory,e.inquiry_draft,e.earliest_until into v_catalog,v_inventory,v_inquiry,v_until from zc_private.bridge_entitlements(p_portal,v_now) e;
 if v_until is not null then v_lease:=least(v_lease,v_until);end if;
 -- Only accepted capability responses count. This is not a client acknowledgement.
 update zc_private.bridge_read_windows w set last_success_at=v_now,last_issued_at=v_credential.issued_at,last_catalog=v_catalog,last_inventory=v_inventory,last_inquiry=v_inquiry,last_lease_until=v_lease where w.portal_id=p_portal;
 return jsonb_build_object('version',2,'portalId',p_portal,'modules',jsonb_build_object('catalog',v_catalog,'inventory',v_inventory,'inquiryDraft',v_inquiry),'checkedAt',v_now,'leaseUntil',v_lease);
end;
$function$;
-- Only authorized staff see the projection. No secrets, raw offers, or business data.
create function zc_private.bridge_diagnostics(p_portal uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 p public.zc_portal_projects%rowtype;
 c public.zc_bridge_credentials%rowtype;
 w zc_private.bridge_read_windows%rowtype;
 i zc_private.bridge_installations%rowtype;
 t timestamptz:=clock_timestamp();
 e record;
 credential_state text;
 observation_state text;
 observed boolean;
 pending boolean;
 modules jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.zc_staff s where s.user_id=auth.uid() and s.active and s.role in ('owner','admin')) then return null;end if;
 select x.* into p from public.zc_portal_projects x where x.id=p_portal and x.is_test;
 if not found then return null;end if;
 select x.* into c from public.zc_bridge_credentials x where x.portal_id=p_portal and x.is_test;
 select x.* into w from zc_private.bridge_read_windows x where x.portal_id=p_portal;
 select x.* into i from zc_private.bridge_installations x where x.portal_id=p_portal;
 select * into e from zc_private.bridge_entitlements(p_portal,t);
 credential_state:=case when c.portal_id is null then 'unissued' when c.revoked then 'revoked' when c.expires_at<=t then 'expired' else 'active' end;
 observed:=coalesce(w.last_issued_at=c.issued_at and w.last_success_at is not null,false);
 observation_state:=case when not p.published or credential_state<>'active' then 'blocked' when not observed then 'unobserved' when w.last_success_at>=t-interval '5 minutes' then 'recent' else 'stale' end;
 select exists(select 1 from zc_private.bridge_provision_requests r where r.portal_id=p_portal and r.state='pending' and r.deadline>t) into pending;
 select jsonb_agg(jsonb_build_object('key',k.key,
 'entitled',k.entitled,'effective',k.entitled and p.published and credential_state='active',
 'reason',case when o.id is null then 'missing' when not o.visible then 'hidden' when o.status='suspended' then 'suspended' when o.status in ('trial','active') and o.valid_until is not null and o.valid_until<=t then 'expired' when o.status not in ('trial','active') then 'not_authorized' when o.valid_until is null and not(o.status='active' and o.billing in ('included','one_time')) then 'invalid_expiration' when not k.entitled then 'dependency' when not p.published then 'unpublished' when credential_state<>'active' then 'credential_blocked' else 'allowed' end,
 'last_granted',case when observed then k.last_granted else null end) order by k.ord)
 into modules from (values (1,'catalog',e.catalog,w.last_catalog),(2,'inventory',e.inventory,w.last_inventory),(3,'inquiry_draft',e.inquiry_draft,w.last_inquiry)) k(ord,key,entitled,last_granted)
 left join public.zc_module_offers o on o.portal_id=p_portal and o.is_test and o.module_key=k.key;
 return jsonb_build_object('portal_id',p_portal,'server_now',t,'published',p.published,'credential_state',credential_state,
 'expires_at',c.expires_at,'registered',i.portal_id is not null,'pending',pending,
 'observation_state',observation_state,'last_success_at',case when observed then w.last_success_at else null end,'last_lease_until',case when observed then w.last_lease_until else null end,
 'window_reads',case when w.window_start=date_trunc('minute',t) then w.hits else 0 end,
 'modules',modules);
end;
$$;
revoke all on function zc_private.bridge_diagnostics(uuid) from public,anon,authenticated,service_role;
grant execute on function zc_private.bridge_diagnostics(uuid) to authenticated;
create function public.zc_bridge_diagnostics(p_portal uuid)
returns jsonb language sql security invoker set search_path='' as $$ select zc_private.bridge_diagnostics(p_portal); $$;
revoke all on function public.zc_bridge_diagnostics(uuid) from public,anon,authenticated,service_role;
grant execute on function public.zc_bridge_diagnostics(uuid) to authenticated;
