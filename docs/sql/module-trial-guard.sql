begin;
-- Existing staff RLS controls offer edits. This invoker guard applies to every write path.
create function zc_private.guard_module_trial()
returns trigger language plpgsql security invoker set search_path='' as $$
declare v_now timestamptz:=statement_timestamp();
begin
 if tg_op='UPDATE' then
  if new.id is distinct from old.id or new.portal_id is distinct from old.portal_id or new.module_key is distinct from old.module_key or new.is_test is distinct from old.is_test then
   raise exception 'Offer identity is immutable' using errcode='22023';
  end if;
  if old.status='trial' and new.status='trial' then
   if new.valid_until is distinct from old.valid_until then raise exception 'Trial expiration is immutable' using errcode='22023';end if;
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
create trigger zc_module_trial_guard before insert or update on public.zc_module_offers for each row execute function zc_private.guard_module_trial();
commit;
