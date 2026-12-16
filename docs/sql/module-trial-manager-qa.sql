begin;
do $qa$
declare
 p uuid; u uuid; a uuid; ext uuid; rst uuid; op uuid:=gen_random_uuid(); op2 uuid:=gen_random_uuid();
 prev timestamptz; upd timestamptz; r record; n integer; refused boolean;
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
 values(p,'catalog','QA trial extension','Rollback fixture','monthly',1000,0,true,'available',true) returning id,updated_at into ext,upd;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict r from public.zc_trial_admin(ext,'check',null,null,null,null);
 if r.can_extend or r.can_restart or r.exception_used then raise exception 'exception before initial trial'; end if;
 select * into strict r from public.zc_staff_start_trial(ext,upd,7);
 prev:=r.valid_until;
 select * into strict r from public.zc_trial_admin(ext,'check',null,null,null,null);
 if not r.can_extend or r.can_restart or r.exception_used then raise exception 'active trial eligibility'; end if;
 upd:=r.updated_at;
 refused:=false;
 begin
  update public.zc_module_offers set valid_until=valid_until+interval '7 days' where id=ext;
 exception when invalid_parameter_value then refused:=true;
 end;
 if not refused then raise exception 'direct extension allowed'; end if;
 select count(*) into n from public.zc_trial_admin(ext,'extend',op,30,'QA invalid duration',upd);
 if n<>0 then raise exception 'excess duration'; end if;
 select count(*) into n from public.zc_trial_admin(ext,'extend',op,7,'QA stale revision',upd-interval '1 second');
 if n<>0 then raise exception 'stale revision allowed'; end if;
 select count(*) into n from public.zc_trial_admin(ext,'restart',op,7,'QA restart active trial',upd);
 if n<>0 then raise exception 'restart active trial'; end if;
 select * into strict r from public.zc_trial_admin(ext,'extend',op,15,'QA approved extension',upd);
 if r.valid_until<>prev+interval '15 days' or not r.exception_used or r.can_extend or r.can_restart or jsonb_array_length(r.history)<>1 then raise exception 'extension not granted'; end if;
 select * into strict r from public.zc_trial_admin(ext,'extend',op,15,'QA approved extension',upd);
 if r.valid_until<>prev+interval '15 days' or jsonb_array_length(r.history)<>1 then raise exception 'retry extended twice'; end if;
 select count(*) into n from public.zc_trial_admin(ext,'extend',gen_random_uuid(),7,'QA second extension',r.updated_at);
 if n<>0 then raise exception 'second exception granted'; end if;
 execute 'reset role';
 -- Short-lived fixture only, not a real offer; clock advances before checking.
 insert into public.zc_module_offers(portal_id,module_key,title,description,billing,price_cents,setup_cents,visible,status,valid_until,is_test)
 values(p,'inquiry_draft','QA trial restart','Rollback fixture','monthly',1000,0,true,'trial',statement_timestamp()+interval '1 millisecond',true)
 returning id into rst;
 perform pg_sleep(0.03);
 execute 'set local role authenticated';
 select * into strict r from public.zc_trial_admin(rst,'check',null,null,null,null);
 if r.can_extend or not r.can_restart or r.exception_used then raise exception 'expired trial eligibility'; end if;
 upd:=r.updated_at;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select count(*) into n from public.zc_trial_admin(rst,'check',null,null,null,null);
 if n<>0 then raise exception 'client can read admin history'; end if;
 select count(*) into n from public.zc_trial_admin(rst,'restart',op2,7,'QA client self authorization',upd);
 if n<>0 then raise exception 'client could self-grant'; end if;
 select * into strict r from public.zc_module_usage_v3(p) where offer_id=ext;
 if not r.trial_used or not r.trial_exception_used or not r.trial_exception_active or r.trial_exception_days<>15 or r.trial_exception_kind<>'extend' then raise exception 'client usage classification wrong';end if;
 select count(*) into n from public.zc_module_usage_v3(gen_random_uuid());
 if n<>0 then raise exception 'foreign portal data';end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict r from public.zc_trial_admin(rst,'restart',op2,7,'QA approved restart',upd);
 if not r.exception_used or r.valid_until<=r.server_now or r.valid_until>r.server_now+interval '7 days' or r.history->0->>'action'<>'restart' then raise exception 'restart failed'; end if;
 select count(*) into n from public.zc_trial_admin(rst,'extend',gen_random_uuid(),7,'QA extra extension',r.updated_at);
 if n<>0 then raise exception 'extension after restart'; end if;
 update public.zc_module_offers set status='suspended' where id=rst;
 select * into strict r from public.zc_trial_admin(rst,'check',null,null,null,null);
 if r.can_restart or r.can_extend then raise exception 'suspended trial eligible'; end if;
 if has_table_privilege('authenticated','zc_private.module_trial_exceptions','INSERT') or has_table_privilege('authenticated','zc_private.module_trial_exceptions','SELECT') or has_function_privilege('anon','public.zc_trial_admin(uuid,text,uuid,integer,text,timestamptz)','EXECUTE') then raise exception 'trial ledger exposed'; end if;
 execute 'reset role';
end $qa$;
select 'MODULE_TRIAL_MANAGER_SQL_PASS' as result;
rollback;