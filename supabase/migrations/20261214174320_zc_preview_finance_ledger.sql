begin;
create table public.zc_finance (
 id uuid primary key default gen_random_uuid(),
 project_id uuid references public.zc_projects(id),
 kind text not null check(kind in ('payment','expense','reversal')),
 category text not null check(category in ('advance','partial','final','domain','hosting','software','labor','other','correction')),
 amount_cents bigint not null check(amount_cents between 1 and 100000000),
 method text not null check(method in ('zelle','cash','bank','card','other','none')),
 occurred_on date not null check(occurred_on between date '2000-01-01' and date '2100-01-01'),
 note text not null default '' check(char_length(note)<=1000),
 reverses_id uuid unique references public.zc_finance(id),
 is_test boolean not null default true check(is_test),
 created_at timestamptz not null default now(),
 check((kind='payment' and project_id is not null and category in ('advance','partial','final') and reverses_id is null) or (kind='expense' and category in ('domain','hosting','software','labor','other') and reverses_id is null) or (kind='reversal' and category='correction' and reverses_id is not null and char_length(btrim(note))>0))
);
create index zc_finance_project_idx on public.zc_finance(project_id);
create index zc_finance_date_idx on public.zc_finance(occurred_on desc,created_at desc);
alter table public.zc_finance enable row level security;
revoke all on public.zc_finance from public,anon,authenticated;
grant select,insert on public.zc_finance to authenticated;
create policy zc_finance_read on public.zc_finance for select to authenticated using(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create policy zc_finance_insert on public.zc_finance for insert to authenticated with check(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')) and (project_id is null or exists(select 1 from public.zc_projects p where p.id=zc_finance.project_id and p.is_test)));
create function zc_private.finance_validate() returns trigger language plpgsql security invoker set search_path='' as $$
declare original public.zc_finance%rowtype;
begin
 if new.kind='reversal' then
  select * into original from public.zc_finance where id=new.reverses_id;
  if not found or original.kind='reversal' or original.project_id is distinct from new.project_id or original.amount_cents<>new.amount_cents or original.method<>new.method or new.occurred_on<original.occurred_on then raise exception 'Invalid reversal' using errcode='22023'; end if;
 end if;
 return new;
end;$$;
revoke all on function zc_private.finance_validate() from public,anon,authenticated;
create trigger zc_finance_validate before insert on public.zc_finance for each row execute function zc_private.finance_validate();
create or replace function zc_private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare entity_key uuid;
begin
 if tg_table_schema <> 'public' or tg_table_name not in ('zc_staff','zc_contacts','zc_inquiries','zc_quotes','zc_projects','zc_finance') then raise exception 'Invalid audit source'; end if;
 if auth.uid() is not null and not exists(select 1 from public.zc_staff where user_id=auth.uid() and active) then raise exception 'Inactive staff'; end if;
 if tg_op='DELETE' then entity_key=coalesce((to_jsonb(old)->>'id')::uuid,(to_jsonb(old)->>'user_id')::uuid);
 else entity_key=coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(new)->>'user_id')::uuid); end if;
 insert into public.zc_activity(actor_id,entity,entity_id,operation) values(auth.uid(),tg_table_name,entity_key,tg_op);
 if tg_op='DELETE' then return old; end if; return new;
end;$$;
revoke all on function zc_private.audit_change() from public,anon,authenticated;
create trigger zc_finance_audit after insert on public.zc_finance for each row execute function zc_private.audit_change();
create view public.zc_finance_totals with(security_invoker=true) as
select coalesce(sum(f.amount_cents) filter(where f.kind='payment' and r.id is null),0)::bigint as paid_cents,
coalesce(sum(f.amount_cents) filter(where f.kind='expense' and r.id is null),0)::bigint as expense_cents,
count(*)::bigint as movement_count
from public.zc_finance f left join public.zc_finance r on r.reverses_id=f.id
where f.is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'))
having exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'));
create view public.zc_finance_projects with(security_invoker=true) as
select p.id,p.title,p.status,p.quote_id,
case when q.status='accepted' then q.amount_cents else null end as quoted_cents,
coalesce(t.paid_cents,0)::bigint as paid_cents,coalesce(t.expense_cents,0)::bigint as expense_cents,
case when q.status='accepted' then q.amount_cents-coalesce(t.paid_cents,0) else null end::bigint as balance_cents
from public.zc_projects p left join public.zc_quotes q on q.id=p.quote_id and q.is_test
left join (select f.project_id,sum(f.amount_cents) filter(where f.kind='payment') as paid_cents,sum(f.amount_cents) filter(where f.kind='expense') as expense_cents from public.zc_finance f where f.kind in ('payment','expense') and f.is_test and not exists(select 1 from public.zc_finance r where r.reverses_id=f.id) group by f.project_id) t on t.project_id=p.id
where p.is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin'));
revoke all on public.zc_finance_totals,public.zc_finance_projects from public,anon,authenticated;
grant select on public.zc_finance_totals,public.zc_finance_projects to authenticated;
commit;
