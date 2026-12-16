begin;
-- Existing test sessions must be empty; do not infer historical usage.
do $$ begin
 if exists(select 1 from public.zc_module_preview_sessions) then raise exception 'Reconcile existing preview history first'; end if;
end $$;
alter table public.zc_module_preview_sessions
 add column activation_count smallint not null default 1 check (activation_count between 1 and 3);
create or replace function public.zc_start_module_preview(p_portal uuid,p_user uuid,p_module text)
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
 (portal_id,user_id,module_key,starts_at,ends_at,revoked,is_test,activation_count)
 values(p_portal,p_user,p_module,v_now,v_now+interval '15 minutes',false,true,1)
 on conflict (portal_id,module_key) do update
 set user_id=excluded.user_id,starts_at=excluded.starts_at,ends_at=excluded.ends_at,revoked=false,
 activation_count=s.activation_count+1
 where s.starts_at<=v_now-interval '24 hours' and s.activation_count<3
 returning s.starts_at,s.ends_at;
end;
$$;
revoke all on function public.zc_start_module_preview(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.zc_start_module_preview(uuid,uuid,text) to service_role;
commit;
