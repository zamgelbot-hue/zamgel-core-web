begin;
revoke insert,update on public.zc_portal_members from authenticated;
grant insert(portal_id,user_id,active),update(active) on public.zc_portal_members to authenticated;
create function zc_private.guard_client_membership() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if new.user_id<>old.user_id or new.portal_id<>old.portal_id then raise exception 'Membership identity is immutable'; end if;
 end if;
 if not exists(select 1 from public.zc_portal_projects p where p.id=new.portal_id and p.is_test) then raise exception 'Test portal required'; end if;
 if new.active and not exists(select 1 from auth.users u where u.id=new.user_id and u.email is not null and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=now()) and not exists(select 1 from public.zc_staff s where s.user_id=u.id)) then raise exception 'Verified non-staff client account required'; end if;
 return new;
end;$$;
revoke all on function zc_private.guard_client_membership() from public,anon,authenticated;
create trigger zc_guard_client_membership before insert or update on public.zc_portal_members for each row execute function zc_private.guard_client_membership();
create function zc_private.client_by_email(p_email text) returns table(user_id uuid,email text) language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zc_staff s where s.user_id=auth.uid() and s.active and s.role in ('owner','admin')) then raise exception 'Unauthorized' using errcode='42501'; end if;
 if p_email is null or length(trim(p_email)) not between 3 and 254 or position('@' in p_email)=0 then raise exception 'Invalid email'; end if;
 return query select u.id,u.email::text from auth.users u where lower(u.email)=lower(trim(p_email)) and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=now()) and not exists(select 1 from public.zc_staff s where s.user_id=u.id) limit 2;
end;$$;
revoke all on function zc_private.client_by_email(text) from public,anon,authenticated;
grant usage on schema zc_private to authenticated;
grant execute on function zc_private.client_by_email(text) to authenticated;
create function public.zc_client_by_email(p_email text) returns table(user_id uuid,email text) language sql stable security invoker set search_path='' as $$select * from zc_private.client_by_email(p_email)$$;
revoke all on function public.zc_client_by_email(text) from public,anon,authenticated;
grant execute on function public.zc_client_by_email(text) to authenticated;
commit;
