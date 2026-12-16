begin;
do $qa$
declare
 p uuid; u uuid; a uuid; op uuid:=gen_random_uuid(); secret text:=repeat('c',64);
 issued timestamptz; r record; n integer; capability jsonb;
begin
 select pp.id,m.user_id into strict p,u from public.zc_portal_projects pp join public.zc_portal_members m on m.portal_id=pp.id
 where pp.is_test and pp.published and m.active and not exists(select 1 from public.zc_staff s where s.user_id=m.user_id and s.active) limit 1;
 select s.user_id into strict a from public.zc_staff s where s.active and s.role='owner' limit 1;
 insert into public.zc_projects(contact_id,title,description,is_test)
 select pr.contact_id,'QA isolated bridge control project','Rollback QA fixture',true from public.zc_projects pr join public.zc_portal_projects pp on pp.project_id=pr.id where pp.id=p and pr.is_test returning id into p;
 insert into public.zc_portal_projects(project_id,title,summary,published,is_test) values(p,'QA isolated bridge control','Rollback QA fixture',true,true) returning id into p;
 insert into public.zc_portal_members(portal_id,user_id,active) values(p,u,true);
 if has_function_privilege('anon','public.zc_bridge_admin(uuid,text,uuid,text,timestamptz)','EXECUTE') or has_table_privilege('authenticated','zc_private.bridge_revocations','SELECT') or has_table_privilege('authenticated','zc_private.bridge_revocations','INSERT') then raise exception 'admin exposure'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict r from public.zc_bridge_admin(p,'check',null,null,null);
 if r.status<>'unissued' or r.issued_at is not null then raise exception 'unissued state invalid';end if;
 execute 'reset role';
 insert into public.zc_bridge_credentials(portal_id,secret_digest,revoked,is_test,issued_at,expires_at)
 values(p,encode(sha256(convert_to(secret,'UTF8')),'hex'),false,true,clock_timestamp(),clock_timestamp()+interval '1 hour') returning issued_at into issued;
 execute 'set local role anon';
 capability:=public.zc_bridge_capability(p,secret);
 if capability is null then raise exception 'initial capability unavailable'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select count(*) into n from public.zc_bridge_admin(p,'check',null,null,null);
 if n<>0 then raise exception 'client can read';end if;
 select count(*) into n from public.zc_bridge_admin(p,'revoke',op,'QA unauthorized revocation',issued);
 if n<>0 then raise exception 'client can revoke';end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 select * into strict r from public.zc_bridge_admin(p,'check',null,null,null);
 if r.status<>'active' or r.issued_at<>issued or r.last_window_reads<>1 or r.last_window_at is null or to_jsonb(r)?'secret_digest' then raise exception 'active state invalid';end if;
 select count(*) into n from public.zc_bridge_admin(p,'revoke',op,'QA stale revocation',issued-interval '1 second');
 if n<>0 then raise exception 'stale generation accepted'; end if;
 select count(*) into n from public.zc_bridge_admin(p,'revoke',op,'x',issued);
 if n<>0 then raise exception 'short reason accepted'; end if;
 select * into strict r from public.zc_bridge_admin(p,'revoke',op,'QA voluntary revocation',issued);
 if r.status<>'revoked' or jsonb_array_length(r.history)<>1 or r.history#>>'{0,actor_id}'<>a::text then raise exception 'revocation not recorded';end if;
 select * into strict r from public.zc_bridge_admin(p,'revoke',op,'QA voluntary revocation',issued);
 if r.status<>'revoked' or jsonb_array_length(r.history)<>1 then raise exception 'retry not idempotent';end if;
 select count(*) into n from public.zc_bridge_admin(p,'revoke',op,'Different reason',issued);
 if n<>0 then raise exception 'mismatched retry accepted';end if;
 execute 'reset role';
 execute 'set local role anon';
 if public.zc_bridge_capability(p,secret) is not null then raise exception 'revoked transport accepted';end if;
 execute 'reset role';
 update public.zc_bridge_credentials set revoked=false,issued_at=clock_timestamp()-interval '2 hours',expires_at=clock_timestamp()-interval '1 hour' where portal_id=p;
 execute 'set local role authenticated';
 select * into strict r from public.zc_bridge_admin(p,'check',null,null,null);
 if r.status<>'expired' then raise exception 'expired state invalid';end if;
 execute 'reset role';
end $qa$;
select 'BRIDGE_CONTROL_SQL_PASS' result;
rollback;