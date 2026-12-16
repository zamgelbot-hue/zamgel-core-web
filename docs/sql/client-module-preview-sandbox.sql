-- Authenticated, test-only sandbox access. Never accepts a caller-supplied user ID.
create or replace function zc_private.client_module_preview(p_portal uuid, p_module text, p_action text)
returns table(state text, starts_at timestamptz, ends_at timestamptz, server_now timestamptz,
              preview_used integer, next_preview_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
 v_user uuid := auth.uid();
 v_now timestamptz := statement_timestamp();
 v_start timestamptz;
 v_end timestamptz;
 v_count integer;
begin
 if v_user is null or p_module is null or p_module not in ('catalog','inventory','inquiry_draft')
 or p_action is null or p_action not in ('check','start') then return; end if;
 if not exists (
  select 1 from public.zc_portal_projects p
  join public.zc_portal_members m on m.portal_id=p.id
  join public.zc_module_offers o on o.portal_id=p.id
  where p.id=p_portal and p.is_test and p.published and m.user_id=v_user and m.active
    and o.module_key=p_module and o.visible and o.is_test
    and (o.status='available' or (o.status in ('trial','active') and o.valid_until<=v_now))
    and not exists(select 1 from public.zc_staff st where st.user_id=v_user and st.active)
 ) then return; end if;
 -- Recover an active session first, including the third activation.
 select r.starts_at,r.ends_at into v_start,v_end from public.zc_read_module_preview(p_portal,v_user,p_module) r;
 if v_end is null and p_action='start' then
  select r.starts_at,r.ends_at into v_start,v_end from public.zc_start_module_preview(p_portal,v_user,p_module) r;
  -- Concurrent/retried requests may have created this user's session.
  if v_end is null then
   select r.starts_at,r.ends_at into v_start,v_end from public.zc_read_module_preview(p_portal,v_user,p_module) r;
  end if;
 end if;
 select s.activation_count,s.starts_at+interval '24 hours' into v_count,next_preview_at
 from public.zc_module_preview_sessions s where s.portal_id=p_portal and s.module_key=p_module;
 preview_used := coalesce(v_count,0);
 server_now := clock_timestamp();
 if v_end is not null and v_end>server_now then
  state:='active'; starts_at:=v_start; ends_at:=v_end;
 elsif preview_used>=3 then state:='exhausted';
 elsif next_preview_at>server_now then state:='cooldown';
 else state:='ready';
 end if;
 if preview_used>=3 then next_preview_at:=null; end if;
 return next;
end;
$$;
revoke all on function zc_private.client_module_preview(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function zc_private.client_module_preview(uuid,text,text) to authenticated;
create or replace function public.zc_client_module_preview(p_portal uuid,p_module text,p_action text)
returns table(state text,starts_at timestamptz,ends_at timestamptz,server_now timestamptz,
              preview_used integer,next_preview_at timestamptz)
language sql security invoker set search_path = '' as $$
 select * from zc_private.client_module_preview(p_portal,p_module,p_action);
$$;
revoke all on function public.zc_client_module_preview(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_client_module_preview(uuid,text,text) to authenticated;
