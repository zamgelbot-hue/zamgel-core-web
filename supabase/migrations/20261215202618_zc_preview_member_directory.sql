begin;
alter table public.zc_portal_members add column display_name text not null default '' check(char_length(display_name)<=120);
alter table public.zc_portal_members add column business_role text not null default '' check(char_length(business_role)<=100);
grant insert(display_name,business_role),update(display_name,business_role) on public.zc_portal_members to authenticated;
create function zc_private.portal_member_directory(p_portal uuid) returns table(id uuid,user_id uuid,active boolean,created_at timestamptz,display_name text,business_role text,email text) language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zc_staff s where s.user_id=auth.uid() and s.active and s.role in ('owner','admin')) then raise exception 'Unauthorized' using errcode='42501';end if;
 return query select m.id,m.user_id,m.active,m.created_at,m.display_name,m.business_role,u.email::text from public.zc_portal_members m join public.zc_portal_projects p on p.id=m.portal_id and p.is_test join auth.users u on u.id=m.user_id where m.portal_id=p_portal order by m.created_at desc,m.id desc limit 101;
end;$$;
revoke all on function zc_private.portal_member_directory(uuid) from public,anon,authenticated;
grant execute on function zc_private.portal_member_directory(uuid) to authenticated;
create function public.zc_portal_member_directory(p_portal uuid) returns table(id uuid,user_id uuid,active boolean,created_at timestamptz,display_name text,business_role text,email text) language sql stable security invoker set search_path='' as $$select * from zc_private.portal_member_directory(p_portal)$$;
revoke all on function public.zc_portal_member_directory(uuid) from public,anon,authenticated;
grant execute on function public.zc_portal_member_directory(uuid) to authenticated;
commit;
