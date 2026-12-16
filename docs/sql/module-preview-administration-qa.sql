begin;
do $qa$
declare
 p uuid; u uuid; a uuid; o uuid; op uuid:=gen_random_uuid(); rev uuid:=gen_random_uuid(); r record; n integer; started timestamptz;
begin
 select pp.id,m.user_id into strict p,u from public.zc_portal_projects pp join public.zc_portal_members m on m.portal_id=pp.id
 where pp.is_test and pp.published and m.active and not exists(select 1 from public.zc_staff s where s.user_id=m.user_id and s.active) limit 1;
 select s.user_id into strict a from public.zc_staff s where s.active and s.role='owner' limit 1;
 -- Clone a fresh test portal in this rollback transaction; never replace the linked lab.
 insert into public.zc_projects(contact_id,title,description,is_test)
 select pr.contact_id,'QA bridge isolated project','Rollback QA fixture',true from public.zc_projects pr join public.zc_portal_projects pp on pp.project_id=pr.id where pp.id=p and pr.is_test
 returning id into p;
 insert into public.zc_portal_projects(project_id,title,summary,published,is_test) values(p,'QA bridge isolated portal','Rollback QA fixture',true,true) returning id into p;
 insert into public.zc_portal_members(portal_id,user_id,active) values(p,u,true);

 insert into public.zc_module_offers(portal_id,module_key,title,description,billing,price_cents,setup_cents,visible,status,is_test)
 values(p,'catalog','QA courtesy','Rollback fixture','monthly',1000,0,true,'available',true) returning id into o;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict r from public.zc_preview_admin(o,'check',null,null,null);
 if r.base_used<>0 or r.courtesy_granted<>0 then raise exception 'initial counters'; end if;
 select count(*) into n from public.zc_preview_admin(o,'grant',op,'QA courtesy before quota',null);
 if n<>0 then raise exception 'grant before exhaustion'; end if;
 execute 'reset role';
 insert into public.zc_module_preview_sessions(portal_id,user_id,module_key,starts_at,ends_at,revoked,is_test,activation_count)
 values(p,u,'catalog',statement_timestamp()-interval '1 hour',statement_timestamp()-interval '45 minutes',false,true,3);
 execute 'set local role authenticated';
 select * into strict r from public.zc_preview_admin(o,'grant',op,'QA first courtesy',null);
 if r.courtesy_granted<>1 or r.courtesy_available<>1 or r.base_used<>3 then raise exception 'grant failed'; end if;
 select * into strict r from public.zc_preview_admin(o,'grant',op,'QA first courtesy',null);
 if r.courtesy_granted<>1 then raise exception 'retry duplicated grant'; end if;
 select count(*) into n from public.zc_preview_admin(o,'grant',gen_random_uuid(),'QA duplicate pending',null);
 if n<>0 then raise exception 'second pending grant'; end if;
 select count(*) into n from public.zc_client_module_preview_v2(p,'catalog','start');
 if n<>0 then raise exception 'staff entered client sandbox'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select count(*) into n from public.zc_preview_admin(o,'check',null,null,null);
 if n<>0 then raise exception 'client read administrator history'; end if;
 select count(*) into n from public.zc_preview_admin(o,'grant',gen_random_uuid(),'QA self grant',null);
 if n<>0 then raise exception 'client self-grant'; end if;
 select * into strict r from public.zc_client_module_preview_v2(p,'catalog','start');
 if r.state<>'cooldown' or r.courtesy_available<>1 or r.preview_used<>3 then raise exception 'courtesy bypassed cooldown'; end if;
 select * into strict r from public.zc_module_usage_v2(p) where offer_id=o;
 if r.courtesy_available<>1 or r.preview_remaining<>0 then raise exception 'usage mismatch'; end if;
 execute 'reset role';
 update public.zc_module_preview_sessions set starts_at=statement_timestamp()-interval '25 hours',ends_at=statement_timestamp()-interval '24 hours 45 minutes' where portal_id=p and module_key='catalog';
 execute 'set local role authenticated';
 select * into strict r from public.zc_client_module_preview_v2(p,'catalog','check');
 if r.state<>'ready' or r.courtesy_available<>1 or r.courtesy_used<>0 then raise exception 'check consumed courtesy'; end if;
 select * into strict r from public.zc_client_module_preview_v2(p,'catalog','start');
 if r.state<>'active' or r.courtesy_used<>1 or r.courtesy_available<>0 or r.preview_used<>3 or r.ends_at-r.starts_at<>interval '15 minutes' then raise exception 'courtesy consumption failed'; end if;
 started:=r.starts_at;
 select * into strict r from public.zc_client_module_preview_v2(p,'catalog','start');
 if r.state<>'active' or r.courtesy_used<>1 or r.starts_at<>started then raise exception 'retry consumed twice'; end if;
 select count(*) into n from public.zc_client_module_preview_v2(gen_random_uuid(),'catalog','start');
 if n<>0 then raise exception 'foreign portal accepted'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select count(*) into n from public.zc_preview_admin(o,'revoke',gen_random_uuid(),'QA stale revoke',started-interval '1 second');
 if n<>0 then raise exception 'stale revoke accepted'; end if;
 select * into strict r from public.zc_preview_admin(o,'revoke',rev,'QA revoked session',started);
 if r.active_session_start is not null or jsonb_array_length(r.history)<>3 then raise exception 'revocation/audit failed'; end if;
 select * into strict r from public.zc_preview_admin(o,'revoke',rev,'QA revoked session',started);
 if jsonb_array_length(r.history)<>3 then raise exception 'duplicate revocation'; end if;
 select * into strict r from public.zc_preview_admin(o,'grant',gen_random_uuid(),'QA second courtesy',null);
 if r.courtesy_granted<>2 or r.courtesy_available<>1 then raise exception 'second courtesy failed'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict r from public.zc_client_module_preview_v2(p,'catalog','check');
 if r.state<>'cooldown' then raise exception 'revoked session still active or cooldown ignored'; end if;
 execute 'reset role';
 update public.zc_module_preview_sessions set starts_at=statement_timestamp()-interval '25 hours',ends_at=statement_timestamp()-interval '24 hours 45 minutes' where portal_id=p and module_key='catalog';
 execute 'set local role authenticated';
 select * into strict r from public.zc_client_module_preview_v2(p,'catalog','start');
 if r.state<>'active' or r.courtesy_used<>2 or r.preview_used<>3 then raise exception 'second courtesy consumption failed'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select count(*) into n from public.zc_preview_admin(o,'grant',gen_random_uuid(),'QA third courtesy',null);
 if n<>0 then raise exception 'third courtesy granted'; end if;
 if has_table_privilege('authenticated','zc_private.module_preview_events','SELECT') or has_table_privilege('authenticated','zc_private.module_preview_events','INSERT') or has_function_privilege('anon','public.zc_preview_admin(uuid,text,uuid,text,timestamptz)','EXECUTE') then raise exception 'exposed audit'; end if;
 execute 'reset role';
end $qa$;
select 'MODULE_PREVIEW_ADMIN_SQL_PASS' as result;
rollback;