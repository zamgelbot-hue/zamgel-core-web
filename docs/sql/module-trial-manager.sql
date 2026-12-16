-- Trial exception ledger; one exception (extend OR restart) per test offer.
-- The existing normal trial remains historical and is never reset.
create table zc_private.module_trial_exceptions (
 id uuid primary key,
 offer_id uuid not null unique references public.zc_module_offers(id),
 actor_id uuid not null,
 action text not null check(action in ('extend','restart')),
 days integer not null check(days in (7,15)),
 reason text not null check(char_length(btrim(reason)) between 5 and 300),
 previous_until timestamptz not null,
 previous_updated_at timestamptz not null,
 new_until timestamptz not null,
 tx_id xid8 not null default pg_current_xact_id(),
 created_at timestamptz not null default clock_timestamp(),
 check(new_until>previous_until)
);
alter table zc_private.module_trial_exceptions enable row level security;
revoke all on table zc_private.module_trial_exceptions from public,anon,authenticated,service_role;

-- Replace the previous guard without weakening its normal-trial restrictions.
-- An expiration change is accepted only with a server-created, transaction-bound
-- audit record matching the actor, offer, previous and next expiration.
create or replace function zc_private.guard_module_trial()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_now timestamptz:=statement_timestamp();
begin
 if tg_op='UPDATE' then
  if new.id is distinct from old.id or new.portal_id is distinct from old.portal_id or new.module_key is distinct from old.module_key or new.is_test is distinct from old.is_test then
   raise exception 'Offer identity is immutable' using errcode='22023';
  end if;
  if old.status='trial' and new.status='trial' then
   if new.valid_until is distinct from old.valid_until then
    if auth.uid() is null or not exists(
      select 1 from zc_private.module_trial_exceptions e
      where e.offer_id=old.id and e.actor_id=auth.uid() and e.tx_id=pg_current_xact_id()
      and e.previous_until=old.valid_until and e.previous_updated_at=old.updated_at and e.new_until=new.valid_until
      and new.is_test and new.visible
      and exists(select 1 from public.zc_staff s where s.user_id=auth.uid() and s.active and s.role in ('owner','admin'))
      and exists(select 1 from public.zc_portal_projects p where p.id=new.portal_id and p.is_test and p.published)
    ) then raise exception 'Trial expiration is immutable outside authorized exception' using errcode='22023'; end if;
   end if;
   return new;
  end if;
 end if;
 if new.status<>'trial' then return new;end if;
 if not new.is_test or not new.visible or not exists(select 1 from public.zc_portal_projects p where p.id=new.portal_id and p.is_test and p.published) then raise exception 'Trial unavailable' using errcode='22023';end if;
 if tg_op='UPDATE' and old.status<>'available' then raise exception 'Trial requires available offer' using errcode='22023';end if;
 if new.valid_until is null or new.valid_until<=v_now or new.valid_until>v_now+interval '30 days' then raise exception 'Trial duration invalid' using errcode='22023';end if;
 if exists(select 1 from public.zc_module_history h where h.offer_id=new.id and (h.before_state->>'status'='trial' or h.after_state->>'status'='trial')) then raise exception 'Trial already used' using errcode='22023';end if;
 return new;
end;
$$;
revoke all on function zc_private.guard_module_trial() from public,anon,authenticated,service_role;

create function zc_private.trial_admin(p_offer uuid,p_action text,p_operation uuid,p_days integer,p_reason text,p_expected_updated_at timestamptz)
returns table(offer_id uuid,offer_status text,valid_until timestamptz,updated_at timestamptz,server_now timestamptz,can_extend boolean,can_restart boolean,exception_used boolean,history jsonb)
language plpgsql security definer set search_path='' as $$
declare
 v_actor uuid:=auth.uid();
 v_offer public.zc_module_offers%rowtype;
 v_event zc_private.module_trial_exceptions%rowtype;
 v_reason text:=btrim(p_reason);
 v_published boolean;
 v_now timestamptz;
 v_next timestamptz;
begin
 if v_actor is null or not exists(select 1 from public.zc_staff s where s.user_id=v_actor and s.active and s.role in ('owner','admin')) then return; end if;
 if p_action is null or p_action not in ('check','extend','restart') then return; end if;
 select o.* into v_offer from public.zc_module_offers o join public.zc_portal_projects p on p.id=o.portal_id
 where o.id=p_offer and o.is_test and p.is_test for update of o;
 if not found then return; end if;
 select p.published into v_published from public.zc_portal_projects p where p.id=v_offer.portal_id and p.is_test;
 v_now:=clock_timestamp();
 select e.* into v_event from zc_private.module_trial_exceptions e where e.offer_id=p_offer;
 exception_used:=found;
 if p_action<>'check' then
  if p_operation is null or p_days is null or p_days not in (7,15) or v_reason is null or char_length(v_reason) not between 5 and 300 or p_expected_updated_at is null then return; end if;
  if exception_used then
   -- Retry only the exact previous operation.
   if v_event.id<>p_operation or v_event.actor_id<>v_actor or v_event.action<>p_action or v_event.days<>p_days or v_event.reason<>v_reason or v_event.previous_updated_at<>p_expected_updated_at then return; end if;
  else
   if v_offer.updated_at<>p_expected_updated_at or not v_published or not v_offer.visible or v_offer.status<>'trial' or v_offer.valid_until is null then return; end if;
   if p_action='extend' then
    if v_offer.valid_until<=v_now then return; end if;
    v_next:=v_offer.valid_until+p_days*interval '24 hours';
   else
    if v_offer.valid_until>v_now then return; end if;
    v_next:=v_now+p_days*interval '24 hours';
   end if;
   insert into zc_private.module_trial_exceptions(id,offer_id,actor_id,action,days,reason,previous_until,previous_updated_at,new_until)
   values(p_operation,p_offer,v_actor,p_action,p_days,v_reason,v_offer.valid_until,v_offer.updated_at,v_next)
   returning * into v_event;
   update public.zc_module_offers o set valid_until=v_next where o.id=p_offer and o.updated_at=p_expected_updated_at and o.status='trial' and o.is_test
   returning o.* into v_offer;
   if not found then raise exception 'Trial change not confirmed' using errcode='40001'; end if;
   exception_used:=true;
  end if;
 end if;
 offer_id:=v_offer.id;offer_status:=v_offer.status;valid_until:=v_offer.valid_until;updated_at:=v_offer.updated_at;server_now:=clock_timestamp();
 can_extend:=coalesce(not exception_used and v_published and v_offer.visible and v_offer.status='trial' and v_offer.valid_until>server_now,false);
 can_restart:=coalesce(not exception_used and v_published and v_offer.visible and v_offer.status='trial' and v_offer.valid_until<=server_now,false);
 select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'action',e.action,'days',e.days,'reason',e.reason,'actor_id',e.actor_id,'actor',coalesce(s.display_name,'Administrador'),'previous_until',e.previous_until,'new_until',e.new_until,'created_at',e.created_at)),'[]'::jsonb)
 into history from zc_private.module_trial_exceptions e left join public.zc_staff s on s.user_id=e.actor_id where e.offer_id=p_offer;
 return next;
end;
$$;
revoke all on function zc_private.trial_admin(uuid,text,uuid,integer,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function zc_private.trial_admin(uuid,text,uuid,integer,text,timestamptz) to authenticated;
create function public.zc_trial_admin(p_offer uuid,p_action text,p_operation uuid,p_days integer,p_reason text,p_expected_updated_at timestamptz)
returns table(offer_id uuid,offer_status text,valid_until timestamptz,updated_at timestamptz,server_now timestamptz,can_extend boolean,can_restart boolean,exception_used boolean,history jsonb)
language sql security invoker set search_path='' as $$ select * from zc_private.trial_admin(p_offer,p_action,p_operation,p_days,p_reason,p_expected_updated_at); $$;
revoke all on function public.zc_trial_admin(uuid,text,uuid,integer,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.zc_trial_admin(uuid,text,uuid,integer,text,timestamptz) to authenticated;

-- Client receives only the exception classification, not its reason or actor.
create function zc_private.module_usage_v3(p_portal uuid)
returns table(offer_id uuid,preview_supported boolean,preview_used integer,preview_remaining integer,next_preview_at timestamptz,trial_used boolean,expiring_soon boolean,courtesy_available integer,courtesy_used integer,trial_exception_used boolean,trial_exception_kind text,trial_exception_days integer,trial_exception_active boolean)
language sql stable security definer set search_path='' as $$
 select u.*,e.id is not null,e.action,e.days,
 coalesce(e.id is not null and o.status='trial' and o.valid_until=e.new_until and o.valid_until>statement_timestamp(),false)
 from zc_private.module_usage_v2(p_portal) u
 join public.zc_module_offers o on o.id=u.offer_id
 left join zc_private.module_trial_exceptions e on e.offer_id=u.offer_id
 where auth.uid() is not null;
$$;
revoke all on function zc_private.module_usage_v3(uuid) from public,anon,authenticated,service_role;
grant execute on function zc_private.module_usage_v3(uuid) to authenticated;
create function public.zc_module_usage_v3(p_portal uuid)
returns table(offer_id uuid,preview_supported boolean,preview_used integer,preview_remaining integer,next_preview_at timestamptz,trial_used boolean,expiring_soon boolean,courtesy_available integer,courtesy_used integer,trial_exception_used boolean,trial_exception_kind text,trial_exception_days integer,trial_exception_active boolean)
language sql stable security invoker set search_path='' as $$ select * from zc_private.module_usage_v3(p_portal); $$;
revoke all on function public.zc_module_usage_v3(uuid) from public,anon,authenticated,service_role;
grant execute on function public.zc_module_usage_v3(uuid) to authenticated;
