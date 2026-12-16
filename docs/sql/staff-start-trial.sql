begin;
create function public.zc_staff_start_trial(p_offer uuid,p_updated_at timestamptz,p_days integer)
returns table(id uuid,valid_until timestamptz)
language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zc_staff s where s.user_id=auth.uid() and s.active and s.role in ('owner','admin')) then raise exception 'Unauthorized' using errcode='42501';end if;
 if p_days is null or p_days not in (7,15,30) or p_updated_at is null then raise exception 'Invalid trial parameters' using errcode='22023';end if;
 return query update public.zc_module_offers o set status='trial',valid_until=statement_timestamp()+p_days*interval '1 day'
 where o.id=p_offer and o.updated_at=p_updated_at and o.is_test and o.visible and o.status='available'
 and exists(select 1 from public.zc_portal_projects p where p.id=o.portal_id and p.published and p.is_test)
 returning o.id,o.valid_until;
end;
$$;
revoke all on function public.zc_staff_start_trial(uuid,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.zc_staff_start_trial(uuid,timestamptz,integer) to authenticated;
commit;
