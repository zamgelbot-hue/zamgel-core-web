begin;
create table zc_private.preview_intake_config (
 id boolean primary key default true check(id),
 secret_hash bytea not null,
 enabled boolean not null default true
);
create table zc_private.preview_intake_receipts (
 request_id uuid primary key,
 payload_hash bytea not null,
 inquiry_id uuid not null unique references public.zc_inquiries(id),
 created_at timestamptz not null default now()
);
create index preview_intake_receipts_created_idx on zc_private.preview_intake_receipts(created_at);
alter table zc_private.preview_intake_config enable row level security;
alter table zc_private.preview_intake_receipts enable row level security;
revoke all on zc_private.preview_intake_config,zc_private.preview_intake_receipts from public,anon,authenticated;
create function zc_private.submit_preview_inquiry(capability text, request_id uuid, payload jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare existing zc_private.preview_intake_receipts%rowtype;
declare digest bytea;
declare result uuid;
declare features text[];
begin
 if auth.uid() is not null or capability is null or length(capability)<>64 or not exists(select 1 from zc_private.preview_intake_config where id and enabled and secret_hash=sha256(convert_to(capability,'UTF8'))) then
  raise exception 'Unauthorized intake' using errcode='42501';
 end if;
 if request_id is null or payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>12000 then raise exception 'Invalid payload' using errcode='22023'; end if;
 if coalesce(length(btrim(payload->>'name')),0) not between 1 and 120 or coalesce(length(btrim(payload->>'business')),0) not between 1 and 120 or coalesce(length(btrim(payload->>'contact')),0) not between 1 and 160 or coalesce(length(btrim(payload->>'details')),0) not between 1 and 1200 or coalesce(payload->>'language','') not in ('es','en') or length(coalesce(payload->>'plan',''))>100 or length(coalesce(payload->>'project',''))>100 or length(coalesce(payload->>'budget',''))>100 or coalesce(jsonb_typeof(payload->'features'),'')<>'array' then
  raise exception 'Invalid payload' using errcode='22023';
 end if;
 if jsonb_array_length(payload->'features')>10 or exists(select 1 from jsonb_array_elements(payload->'features') v where jsonb_typeof(v)<>'string' or length(v#>>'{}')>80) then raise exception 'Invalid features' using errcode='22023'; end if;
 select coalesce(array_agg(v),'{}'::text[]) into features from jsonb_array_elements_text(payload->'features') v;
 digest=sha256(convert_to(payload::text,'UTF8'));
 perform pg_advisory_xact_lock(738821401);
 select * into existing from zc_private.preview_intake_receipts r where r.request_id=submit_preview_inquiry.request_id;
 if found then
  if existing.payload_hash<>digest then raise exception 'Request conflict' using errcode='23505'; end if;
  return existing.inquiry_id;
 end if;
 if (select count(*) from zc_private.preview_intake_receipts where created_at>now()-interval '1 minute')>=5 or (select count(*) from zc_private.preview_intake_receipts where created_at>now()-interval '24 hours')>=30 then
  raise exception 'Preview limit reached' using errcode='P0001';
 end if;
 insert into public.zc_inquiries(name,business,contact_method,language,source,package_key,project_reference,requested_features,budget_range,details,status,is_test)
 values(btrim(payload->>'name'),btrim(payload->>'business'),btrim(payload->>'contact'),payload->>'language','website',nullif(payload->>'plan',''),nullif(payload->>'project',''),features,nullif(payload->>'budget',''),btrim(payload->>'details'),'new',true) returning id into result;
 insert into zc_private.preview_intake_receipts(request_id,payload_hash,inquiry_id) values(submit_preview_inquiry.request_id,digest,result);
 return result;
end;$$;
revoke all on function zc_private.submit_preview_inquiry(text,uuid,jsonb) from public,anon,authenticated;
grant usage on schema zc_private to anon;
grant execute on function zc_private.submit_preview_inquiry(text,uuid,jsonb) to anon;
create function public.zc_submit_preview_inquiry(capability text,request_id uuid,payload jsonb)
returns uuid language sql security invoker set search_path='' as $$select zc_private.submit_preview_inquiry(capability,request_id,payload);$$;
revoke all on function public.zc_submit_preview_inquiry(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.zc_submit_preview_inquiry(text,uuid,jsonb) to anon;
commit;
