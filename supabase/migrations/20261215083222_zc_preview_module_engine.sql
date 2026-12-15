begin;
revoke insert,update on public.zc_module_requests from authenticated;
grant insert(offer_id,kind),update(status) on public.zc_module_requests to authenticated;
revoke update on public.zc_module_offers from authenticated;
grant update(title,description,billing,setup_cents,price_cents,visible,status,valid_until) on public.zc_module_offers to authenticated;
create table public.zc_module_history(
 id uuid primary key default gen_random_uuid(),
 offer_id uuid not null references public.zc_module_offers(id),
 request_id uuid references public.zc_module_requests(id),
 actor_id uuid references auth.users(id),
 event text not null check(event in ('offer_created','offer_changed','request_created','request_resolved')),
 before_state jsonb,
 after_state jsonb not null,
 created_at timestamptz not null default now(),
 is_test boolean not null default true check(is_test)
);
create index zc_module_history_order on public.zc_module_history(offer_id,created_at desc,id desc);
alter table public.zc_module_history enable row level security;
revoke all on public.zc_module_history from public,anon,authenticated;
grant select on public.zc_module_history to authenticated;
create policy zc_module_history_team on public.zc_module_history for select to authenticated using(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create function zc_private.module_request_transition() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status<>'pending' or new.status not in ('approved','declined') then raise exception 'Request decision is final' using errcode='22023'; end if;
 return new;
end;$$;
revoke all on function zc_private.module_request_transition() from public,anon,authenticated;
create trigger zc_module_request_transition before update on public.zc_module_requests for each row execute function zc_private.module_request_transition();
create function zc_private.capture_module_history() returns trigger language plpgsql security definer set search_path='' as $$
declare offer uuid; req uuid; event_name text; previous jsonb; current_state jsonb;
begin
 if tg_table_schema<>'public' then raise exception 'Invalid source';end if;
 if tg_table_name='zc_module_offers' then
  if not new.is_test then raise exception 'Test only';end if;
  offer=new.id;
  current_state=jsonb_build_object('status',new.status,'billing',new.billing,'setup_cents',new.setup_cents,'price_cents',new.price_cents,'valid_until',new.valid_until,'visible',new.visible,'title',new.title,'description',new.description);
  if tg_op='UPDATE' then
   previous=jsonb_build_object('status',old.status,'billing',old.billing,'setup_cents',old.setup_cents,'price_cents',old.price_cents,'valid_until',old.valid_until,'visible',old.visible,'title',old.title,'description',old.description);
   if previous=current_state then return new;end if;
   event_name='offer_changed';
  else event_name='offer_created';end if;
 elsif tg_table_name='zc_module_requests' then
  if not new.is_test then raise exception 'Test only';end if;
  offer=new.offer_id;req=new.id;
  current_state=jsonb_build_object('status',new.status,'kind',new.kind);
  if tg_op='UPDATE' then previous=jsonb_build_object('status',old.status,'kind',old.kind);event_name='request_resolved';
  else event_name='request_created';end if;
 else raise exception 'Invalid source';end if;
 insert into public.zc_module_history(offer_id,request_id,actor_id,event,before_state,after_state) values(offer,req,auth.uid(),event_name,previous,current_state);
 return new;
end;$$;
revoke all on function zc_private.capture_module_history() from public,anon,authenticated;
create trigger zc_module_offer_history after insert or update on public.zc_module_offers for each row execute function zc_private.capture_module_history();
create trigger zc_module_request_history after insert or update on public.zc_module_requests for each row execute function zc_private.capture_module_history();
create function public.zc_test_module_allowed(p_portal uuid,p_module_key text) returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce((select true from public.zc_module_status o join public.zc_portal_projects p on p.id=o.portal_id join public.zc_portal_members m on m.portal_id=p.id where o.portal_id=p_portal and o.module_key=p_module_key and o.visible and o.is_test and o.test_entitled and p.is_test and p.published and m.active and m.user_id=(select auth.uid()) and not exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active) limit 1),false)
$$;
revoke all on function public.zc_test_module_allowed(uuid,text) from public,anon,authenticated;
grant execute on function public.zc_test_module_allowed(uuid,text) to authenticated;
commit;
