begin;
do $qa$
declare v_portal uuid; v_user uuid; v_row record; v_count integer; v_starts timestamptz;
begin
 select p.id,m.user_id into strict v_portal,v_user from public.zc_portal_projects p join public.zc_portal_members m on p.id=m.portal_id where p.is_test and p.published and m.active and not exists(select 1 from public.zc_staff st where st.user_id=m.user_id and st.active) limit 1;
 -- Clone a fresh test portal in this rollback transaction; never replace the linked lab.
 insert into public.zc_projects(contact_id,title,description,is_test)
 select pr.contact_id,'QA bridge isolated project','Rollback QA fixture',true from public.zc_projects pr join public.zc_portal_projects pp on pp.project_id=pr.id where pp.id=v_portal and pr.is_test
 returning id into v_portal;
 insert into public.zc_portal_projects(project_id,title,summary,published,is_test) values(v_portal,'QA bridge isolated portal','Rollback QA fixture',true,true) returning id into v_portal;
 insert into public.zc_portal_members(portal_id,user_id,active) values(v_portal,v_user,true);
 insert into public.zc_module_offers(portal_id,module_key,title,description,billing,price_cents,setup_cents,visible,status,is_test) values(v_portal,'inventory','QA suspended','Rollback fixture','monthly',1000,0,true,'suspended',true);

 insert into public.zc_module_offers(portal_id,module_key,title,description,billing,price_cents,setup_cents,visible,status,is_test) values(v_portal,'catalog','QA sandbox','Rollback only','monthly',1000,0,true,'available',true);
 perform set_config('request.jwt.claim.sub',v_user::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',v_user,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','check');
 if v_row.state<>'ready' or v_row.preview_used<>0 then raise exception 'check consumes quota'; end if;
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','start');
 if v_row.state<>'active' or v_row.preview_used<>1 or v_row.ends_at-v_row.starts_at<>interval '15 minutes' then raise exception 'first session failure'; end if;
 v_starts:=v_row.starts_at;
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','start');
 if v_row.state<>'active' or v_row.preview_used<>1 or v_row.starts_at<>v_starts then raise exception 'retry consumed quota'; end if;
 select count(*) into v_count from public.zc_client_module_preview(gen_random_uuid(),'catalog','start');
 if v_count<>0 then raise exception 'foreign portal accepted'; end if;
 select count(*) into v_count from public.zc_client_module_preview(v_portal,'inventory','start');
 if v_count<>0 then raise exception 'suspended accepted'; end if;
 if has_table_privilege('authenticated','public.zc_module_preview_sessions','UPDATE') or has_function_privilege('anon','public.zc_client_module_preview(uuid,text,text)','EXECUTE') or has_function_privilege('authenticated','public.zc_start_module_preview(uuid,uuid,text)','EXECUTE') then raise exception 'excess privileges'; end if;
 execute 'reset role';
 update public.zc_module_preview_sessions set starts_at=statement_timestamp()-interval '1 hour',ends_at=statement_timestamp()-interval '45 minutes' where portal_id=v_portal and module_key='catalog';
 execute 'set local role authenticated';
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','start');
 if v_row.state<>'cooldown' or v_row.preview_used<>1 then raise exception 'cooldown not enforced'; end if;
 execute 'reset role';
 update public.zc_module_preview_sessions set starts_at=statement_timestamp()-interval '25 hours',ends_at=statement_timestamp()-interval '24 hours 45 minutes',activation_count=2 where portal_id=v_portal and module_key='catalog';
 execute 'set local role authenticated';
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','start');
 if v_row.state<>'active' or v_row.preview_used<>3 then raise exception 'third preview failed'; end if;
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','check');
 if v_row.state<>'active' or v_row.preview_used<>3 then raise exception 'third preview not recoverable'; end if;
 execute 'reset role';
 update public.zc_module_preview_sessions set starts_at=statement_timestamp()-interval '25 hours',ends_at=statement_timestamp()-interval '24 hours 45 minutes' where portal_id=v_portal and module_key='catalog';
 execute 'set local role authenticated';
 select * into strict v_row from public.zc_client_module_preview(v_portal,'catalog','start');
 if v_row.state<>'exhausted' or v_row.preview_used<>3 then raise exception 'fourth preview allowed'; end if;
 execute 'reset role';
 update public.zc_module_offers set visible=false where portal_id=v_portal and module_key='catalog';
 execute 'set local role authenticated';
 select count(*) into v_count from public.zc_client_module_preview(v_portal,'catalog','check');
 if v_count<>0 then raise exception 'hidden offer accepted'; end if;
 execute 'reset role';
end $qa$;
select 'CLIENT_MODULE_PREVIEW_SQL_PASS' as result;
rollback;