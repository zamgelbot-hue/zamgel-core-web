-- Narrow machine-to-machine transport for test portals. No service-role key.
-- Valid installation credentials are rate-limited in the DB. The older HTTP
-- route remains disabled; this RPC never returns credential rows or business data.
create table zc_private.bridge_read_windows(
 portal_id uuid primary key references public.zc_bridge_credentials(portal_id),
 window_start timestamptz not null,
 hits integer not null check(hits between 1 and 60)
);
alter table zc_private.bridge_read_windows enable row level security;
revoke all on table zc_private.bridge_read_windows from public,anon,authenticated,service_role;
create function zc_private.bridge_capability(p_portal uuid,p_secret text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_credential public.zc_bridge_credentials%rowtype;
 v_now timestamptz;
 v_window timestamptz;
 v_hits integer;
 v_catalog boolean:=false;
 v_inventory boolean:=false;
 v_inquiry boolean:=false;
 v_lease timestamptz;
 r record;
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
 for r in select o.module_key,o.valid_until from public.zc_module_offers o
 where o.portal_id=p_portal and o.is_test and o.visible and o.status in ('trial','active')
 and (o.valid_until>v_now or (o.status='active' and o.valid_until is null and o.billing in ('included','one_time')))
 and o.module_key in ('catalog','inventory','inquiry_draft') loop
  if r.module_key='catalog' then v_catalog:=true;elsif r.module_key='inventory' then v_inventory:=true;else v_inquiry:=true;end if;
  if r.valid_until is not null then v_lease:=least(v_lease,r.valid_until);end if;
 end loop;
 return jsonb_build_object('version',2,'portalId',p_portal,'modules',jsonb_build_object('catalog',v_catalog,'inventory',v_catalog and v_inventory,'inquiryDraft',v_catalog and v_inquiry),'checkedAt',v_now,'leaseUntil',v_lease);
end;
$$;
revoke all on function zc_private.bridge_capability(uuid,text) from public,anon,authenticated,service_role;
grant execute on function zc_private.bridge_capability(uuid,text) to anon;
create function public.zc_bridge_capability(p_portal uuid,p_secret text)
returns jsonb language sql security invoker set search_path='' as $$ select zc_private.bridge_capability(p_portal,p_secret); $$;
revoke all on function public.zc_bridge_capability(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_bridge_capability(uuid,text) to anon;
