begin;
-- Narrow read-only projection; no user IDs, raw history or credentials returned.
create function zc_private.module_usage(p_portal uuid)
returns table(offer_id uuid,preview_supported boolean,preview_used integer,preview_remaining integer,next_preview_at timestamptz,trial_used boolean,expiring_soon boolean)
language sql stable security definer set search_path='' as $$
 select o.id,o.module_key in ('catalog','inventory','inquiry_draft'),
 case when o.module_key in ('catalog','inventory','inquiry_draft') then coalesce(s.activation_count,0)::integer end,
 case when o.module_key in ('catalog','inventory','inquiry_draft') then 3-coalesce(s.activation_count,0)::integer end,
 case when s.activation_count<3 then s.starts_at+interval '24 hours' end,
 o.status='trial' or exists(select 1 from public.zc_module_history h where h.offer_id=o.id and (h.before_state->>'status'='trial' or h.after_state->>'status'='trial')),
 coalesce(o.status in ('trial','active') and o.valid_until>statement_timestamp() and o.valid_until<=statement_timestamp()+interval '7 days',false)
 from public.zc_module_offers o
 join public.zc_portal_projects p on p.id=o.portal_id
 left join public.zc_module_preview_sessions s on s.portal_id=o.portal_id and s.module_key=o.module_key
 where auth.uid() is not null and o.portal_id=p_portal and o.is_test and p.is_test
 and (exists(select 1 from public.zc_staff st where st.user_id=auth.uid() and st.active and st.role in ('owner','admin'))
 or (p.published and o.visible and not exists(select 1 from public.zc_staff st where st.user_id=auth.uid() and st.active)
 and exists(select 1 from public.zc_portal_members m where m.portal_id=p.id and m.user_id=auth.uid() and m.active)))
 order by o.id limit 100;
$$;
revoke all on function zc_private.module_usage(uuid) from public,anon,authenticated,service_role;
grant execute on function zc_private.module_usage(uuid) to authenticated;
create function public.zc_module_usage(p_portal uuid)
returns table(offer_id uuid,preview_supported boolean,preview_used integer,preview_remaining integer,next_preview_at timestamptz,trial_used boolean,expiring_soon boolean)
language sql stable security invoker set search_path='' as $$
 select * from zc_private.module_usage(p_portal);
$$;
revoke all on function public.zc_module_usage(uuid) from public,anon,authenticated,service_role;
grant execute on function public.zc_module_usage(uuid) to authenticated;
commit;
