begin;
revoke insert,update on public.zc_portal_projects from authenticated;
grant insert(project_id,title,summary,progress,stage,published,is_test) on public.zc_portal_projects to authenticated;
grant update(title,summary,progress,stage,published) on public.zc_portal_projects to authenticated;
revoke insert,update on public.zc_portal_updates from authenticated;
grant insert(portal_id,title,body,published,work_date,category,highlights,next_step) on public.zc_portal_updates to authenticated;
grant update(title,body,published,work_date,category,highlights,next_step) on public.zc_portal_updates to authenticated;
create function zc_private.guard_project_portal_identity() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.contact_id is distinct from old.contact_id and exists(select 1 from public.zc_portal_projects p where p.project_id=old.id) then raise exception 'Project with a client portal cannot change contact; create a new project' using errcode='22023';end if;
 return new;
end;$$;
revoke all on function zc_private.guard_project_portal_identity() from public,anon,authenticated;
create trigger zc_guard_project_portal_identity before update of contact_id on public.zc_projects for each row execute function zc_private.guard_project_portal_identity();
create function zc_private.lock_portal_parent() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.zc_projects p where p.id=new.project_id and p.is_test for update;
 if not found then raise exception 'Test project required' using errcode='22023';end if;
 return new;
end;$$;
revoke all on function zc_private.lock_portal_parent() from public,anon,authenticated;
create trigger zc_lock_portal_parent before insert on public.zc_portal_projects for each row execute function zc_private.lock_portal_parent();
commit;
