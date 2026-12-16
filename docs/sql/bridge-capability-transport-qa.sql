begin;
do $qa$
declare p uuid; secret text:=repeat('a',64); result jsonb; i integer;
begin
 select id into strict p from public.zc_portal_projects where is_test and published limit 1;
 -- Clone a fresh test portal in this rollback transaction; never replace the linked lab.
 insert into public.zc_projects(contact_id,title,description,is_test)
 select pr.contact_id,'QA bridge isolated project','Rollback QA fixture',true from public.zc_projects pr join public.zc_portal_projects pp on pp.project_id=pr.id where pp.id=p and pr.is_test
 returning id into p;
 insert into public.zc_portal_projects(project_id,title,summary,published,is_test) values(p,'QA bridge isolated portal','Rollback QA fixture',true,true) returning id into p;

 insert into public.zc_bridge_credentials(portal_id,secret_digest,revoked,is_test,issued_at,expires_at)
 values(p,encode(sha256(convert_to(secret,'UTF8')),'hex'),false,true,clock_timestamp(),clock_timestamp()+interval '1 hour');
 insert into public.zc_module_offers(portal_id,module_key,title,description,billing,price_cents,setup_cents,visible,status,is_test) values(p,'catalog','QA bridge','Rollback fixture','included',0,0,true,'active',true);
 execute 'set local role anon';
 if public.zc_bridge_capability(p,repeat('b',64)) is not null or public.zc_bridge_capability(gen_random_uuid(),secret) is not null then raise exception 'invalid credential accepted';end if;
 result:=public.zc_bridge_capability(p,secret);
 if result is null or result#>>'{modules,catalog}'<>'true' or result#>>'{modules,inventory}'<>'false' then raise exception 'capability response invalid';end if;
 for i in 2..60 loop if public.zc_bridge_capability(p,secret) is null then raise exception 'early rate limit';end if;end loop;
 if public.zc_bridge_capability(p,secret) is not null then raise exception 'rate limit not applied';end if;
 execute 'reset role';
 update public.zc_bridge_credentials set revoked=true where portal_id=p;
 execute 'set local role anon';
 if public.zc_bridge_capability(p,secret) is not null then raise exception 'revoked accepted';end if;
 if has_table_privilege('anon','public.zc_bridge_credentials','SELECT') or has_table_privilege('anon','zc_private.bridge_read_windows','UPDATE') then raise exception 'private storage exposed';end if;
 execute 'reset role';
end $qa$;
select 'BRIDGE_CAPABILITY_SQL_PASS' result;
rollback;