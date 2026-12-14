begin;
create table public.zc_portal_messages(
 id uuid primary key,
 portal_id uuid not null references public.zc_portal_projects(id),
 sender_id uuid not null default auth.uid() references auth.users(id),
 sender_role text not null check(sender_role in ('team','client')),
 body text not null check(char_length(btrim(body)) between 1 and 3000),
 created_at timestamptz not null default now(),
 is_test boolean not null default true check(is_test)
);
create index zc_portal_messages_thread_idx on public.zc_portal_messages(portal_id,created_at desc,id desc);
alter table public.zc_portal_messages enable row level security;
revoke all on public.zc_portal_messages from public,anon,authenticated;
grant select on public.zc_portal_messages to authenticated;
grant insert(id,portal_id,body) on public.zc_portal_messages to authenticated;
create function zc_private.message_sender() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 new.sender_id=auth.uid();
 new.sender_role=case when exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) then 'team' else 'client' end;
 new.body=btrim(new.body);
 return new;
end;$$;
revoke all on function zc_private.message_sender() from public,anon,authenticated;
create trigger zc_message_sender before insert on public.zc_portal_messages for each row execute function zc_private.message_sender();
create policy zc_message_staff_read on public.zc_portal_messages for select to authenticated using(exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and is_test);
create policy zc_message_client_read on public.zc_portal_messages for select to authenticated using(is_test and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=zc_portal_messages.portal_id and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active));
create policy zc_message_staff_insert on public.zc_portal_messages for insert to authenticated with check(exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and sender_id=(select auth.uid()) and sender_role='team' and is_test and exists(select 1 from public.zc_portal_projects p where p.id=portal_id and p.published and p.is_test));
create policy zc_message_client_insert on public.zc_portal_messages for insert to authenticated with check(sender_id=(select auth.uid()) and sender_role='client' and is_test and not exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active) and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=zc_portal_messages.portal_id and p.published and p.is_test and m.user_id=(select auth.uid()) and m.active));
commit;
