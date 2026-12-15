begin;
alter table public.zc_quotes add column pricing_detail jsonb;
alter table public.zc_quotes add column recurring_monthly_cents bigint not null default 0 check(recurring_monthly_cents between 0 and 100000000);
alter table public.zc_quotes add column recurring_annual_cents bigint not null default 0 check(recurring_annual_cents between 0 and 100000000);
create function zc_private.validate_quote_pricing() returns trigger language plpgsql security invoker set search_path='' as $$
declare item jsonb; initial_total bigint=0; monthly_total bigint=0; annual_total bigint=0; discount bigint; amount bigint; cadence text; n integer;
begin
 if tg_op='UPDATE' then
  if old.pricing_detail is not null and new.pricing_detail is null then raise exception 'Structured pricing cannot be removed' using errcode='22023';end if;
  if old.status<>'draft' and (old.pricing_detail is not null or new.pricing_detail is not null) and (new.pricing_detail is distinct from old.pricing_detail or new.amount_cents is distinct from old.amount_cents or new.recurring_monthly_cents is distinct from old.recurring_monthly_cents or new.recurring_annual_cents is distinct from old.recurring_annual_cents or new.contact_id is distinct from old.contact_id or new.inquiry_id is distinct from old.inquiry_id or new.title is distinct from old.title or new.scope is distinct from old.scope or new.valid_until is distinct from old.valid_until or new.status='draft') then raise exception 'Issued quote terms are immutable; create a new quote' using errcode='22023';end if;
 end if;
 if new.pricing_detail is null then
  if new.recurring_monthly_cents<>0 or new.recurring_annual_cents<>0 then raise exception 'Pricing detail required' using errcode='22023';end if;
  return new;
 end if;
 if jsonb_typeof(new.pricing_detail)<>'object' or octet_length(new.pricing_detail::text)>32000 or (new.pricing_detail - array['items','discount_cents','terms'])<>'{}'::jsonb or jsonb_typeof(new.pricing_detail->'items') is distinct from 'array' or jsonb_typeof(new.pricing_detail->'discount_cents') is distinct from 'number' or jsonb_typeof(new.pricing_detail->'terms') is distinct from 'string' or char_length(new.pricing_detail->>'terms')>4000 then raise exception 'Invalid pricing detail' using errcode='22023';end if;
 n=jsonb_array_length(new.pricing_detail->'items');
 if n not between 1 and 30 or (new.pricing_detail->>'discount_cents') !~ '^[0-9]{1,9}$' then raise exception 'Invalid pricing count or discount' using errcode='22023';end if;
 discount=(new.pricing_detail->>'discount_cents')::bigint;
 for item in select value from jsonb_array_elements(new.pricing_detail->'items') loop
 if jsonb_typeof(item)<>'object' or (item-array['label','cadence','amount_cents'])<>'{}'::jsonb or jsonb_typeof(item->'label') is distinct from 'string' or char_length(btrim(item->>'label')) not between 1 and 200 or jsonb_typeof(item->'cadence') is distinct from 'string' or coalesce(item->>'cadence','') not in ('one_time','monthly','annual') or jsonb_typeof(item->'amount_cents') is distinct from 'number' or coalesce(item->>'amount_cents','') !~ '^[0-9]{1,9}$' then raise exception 'Invalid line item' using errcode='22023';end if;
 amount=(item->>'amount_cents')::bigint;cadence=item->>'cadence';
 if amount>100000000 then raise exception 'Line amount out of range' using errcode='22023';end if;
 if cadence='one_time' then initial_total=initial_total+amount;elsif cadence='monthly' then monthly_total=monthly_total+amount;else annual_total=annual_total+amount;end if;
 end loop;
 if discount>initial_total or initial_total-discount>100000000 or monthly_total>100000000 or annual_total>100000000 then raise exception 'Invalid quote totals' using errcode='22023';end if;
 new.amount_cents=initial_total-discount;new.recurring_monthly_cents=monthly_total;new.recurring_annual_cents=annual_total;
 return new;
end;$$;
revoke all on function zc_private.validate_quote_pricing() from public,anon,authenticated;
create trigger zc_validate_quote_pricing before insert or update on public.zc_quotes for each row execute function zc_private.validate_quote_pricing();
commit;
