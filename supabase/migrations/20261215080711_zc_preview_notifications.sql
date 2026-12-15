begin;
create table public.zc_notifications(
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references auth.users(id) on delete cascade,
 audience text not null check(audience in ('team','client')),
 kind text not null check(kind in ('inquiry_new','message_new','update_published','review_requested','review_approved','review_changes','module_requested','module_approved','module_declined')),
 source_id uuid not null,
 portal_id uuid references public.zc_portal_projects(id),
 created_at timestamptz not null default now(),
 read_at timestamptz,
 is_test boolean not null default true check(is_test),
 check(audience='team' or portal_id is not null),
 unique(recipient_id,kind,source_id)
);
create index zc_notifications_recipient_time on public.zc_notifications(recipient_id,created_at desc,id desc);
create index zc_notifications_unread on public.zc_notifications(recipient_id,created_at desc) where read_at is null;
alter table public.zc_notifications enable row level security;
revoke all on public.zc_notifications from public,anon,authenticated;
grant select on public.zc_notifications to authenticated;
grant update(read_at) on public.zc_notifications to authenticated;
create policy zc_notification_read on public.zc_notifications for select to authenticated using(recipient_id=(select auth.uid()) and is_test and ((audience='team' and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) or (audience='client' and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=zc_notifications.portal_id and p.is_test and p.published and m.active and m.user_id=(select auth.uid())) and not exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active))));
create policy zc_notification_mark on public.zc_notifications for update to authenticated using(recipient_id=(select auth.uid()) and is_test and ((audience='team' and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) or (audience='client' and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=zc_notifications.portal_id and p.is_test and p.published and m.active and m.user_id=(select auth.uid())) and not exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active)))) with check(recipient_id=(select auth.uid()) and is_test and ((audience='team' and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))) or (audience='client' and exists(select 1 from public.zc_portal_projects p join public.zc_portal_members m on m.portal_id=p.id where p.id=zc_notifications.portal_id and p.is_test and p.published and m.active and m.user_id=(select auth.uid())) and not exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active))));
create function zc_private.notification_read_stamp() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or new.recipient_id<>auth.uid() then raise exception 'Unauthorized'; end if;
 new.read_at=coalesce(old.read_at,now());
 return new;
end;$$;
revoke all on function zc_private.notification_read_stamp() from public,anon,authenticated;
create trigger zc_notification_read_stamp before update on public.zc_notifications for each row execute function zc_private.notification_read_stamp();
create function zc_private.capture_notification() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid; event_kind text; audience_name text; one_recipient uuid; actor uuid=auth.uid();
begin
 if tg_table_schema <> 'public' then raise exception 'Invalid source'; end if;
 if tg_table_name='zc_inquiries' then
   if not new.is_test or new.status<>'new' then return new; end if;
   event_kind='inquiry_new'; audience_name='team';
 elsif tg_table_name='zc_portal_messages' then
   if actor is null or new.sender_id<>actor or not new.is_test then return new; end if;
   target=new.portal_id; event_kind='message_new'; audience_name=case when new.sender_role='team' then 'client' else 'team' end;
 elsif tg_table_name='zc_portal_updates' then
   if actor is null or not new.published then return new; end if;
   if tg_op='UPDATE' then if old.published then return new; end if; end if;
   target=new.portal_id;event_kind='update_published';audience_name='client';
 elsif tg_table_name='zc_review_requests' then
   if actor is null or not new.is_test then return new; end if;
   select u.portal_id into target from public.zc_portal_updates u where u.id=new.update_id and u.published;
   event_kind='review_requested';audience_name='client';
 elsif tg_table_name='zc_review_decisions' then
   if actor is null or new.user_id<>actor then return new; end if;
   select u.portal_id into target from public.zc_review_requests r join public.zc_portal_updates u on u.id=r.update_id where r.id=new.request_id and r.is_test and u.published;
   event_kind=case when new.decision='approved' then 'review_approved' else 'review_changes' end;audience_name='team';
 elsif tg_table_name='zc_module_requests' then
   if actor is null or not new.is_test then return new; end if;
   select o.portal_id into target from public.zc_module_offers o where o.id=new.offer_id and o.is_test and o.visible;
   if tg_op='INSERT' then
     if new.user_id<>actor or new.status<>'pending' then return new; end if;
     event_kind='module_requested';audience_name='team';
   else
     if old.status=new.status or new.status not in ('approved','declined') then return new; end if;
     event_kind=case when new.status='approved' then 'module_approved' else 'module_declined' end;audience_name='client';one_recipient=new.user_id;
   end if;
 else raise exception 'Unknown source'; end if;
 if event_kind<>'inquiry_new' and (target is null or not exists(select 1 from public.zc_portal_projects p where p.id=target and p.is_test and p.published)) then return new; end if;
 if audience_name='team' then
 insert into public.zc_notifications(recipient_id,audience,kind,source_id,portal_id)
 select s.user_id,'team',event_kind,new.id,target from public.zc_staff s where s.active and s.role in ('owner','admin') and (event_kind='inquiry_new' or s.user_id is distinct from actor)
 on conflict(recipient_id,kind,source_id) do nothing;
 else
 insert into public.zc_notifications(recipient_id,audience,kind,source_id,portal_id)
 select m.user_id,'client',event_kind,new.id,target from public.zc_portal_members m where m.portal_id=target and m.active and m.user_id is distinct from actor and (one_recipient is null or m.user_id=one_recipient) and not exists(select 1 from public.zc_staff s where s.user_id=m.user_id and s.active)
 on conflict(recipient_id,kind,source_id) do nothing;
 end if;
 return new;
end;$$;
revoke all on function zc_private.capture_notification() from public,anon,authenticated;
create trigger zc_notify_inquiry after insert on public.zc_inquiries for each row execute function zc_private.capture_notification();
create trigger zc_notify_message after insert on public.zc_portal_messages for each row execute function zc_private.capture_notification();
create trigger zc_notify_update after insert or update of published on public.zc_portal_updates for each row execute function zc_private.capture_notification();
create trigger zc_notify_review_request after insert on public.zc_review_requests for each row execute function zc_private.capture_notification();
create trigger zc_notify_review_decision after insert on public.zc_review_decisions for each row execute function zc_private.capture_notification();
create trigger zc_notify_module_request after insert or update of status on public.zc_module_requests for each row execute function zc_private.capture_notification();
commit;
