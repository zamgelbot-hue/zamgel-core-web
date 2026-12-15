begin;
alter table public.zc_notifications drop constraint zc_notifications_kind_check;
alter table public.zc_notifications add constraint zc_notifications_kind_check check(kind in ('inquiry_new','message_new','update_published','review_requested','review_approved','review_changes','module_requested','module_approved','module_declined','renewal_due','renewal_overdue'));
create table public.zc_renewal_reminders(
 id uuid primary key default gen_random_uuid(),
 service_id uuid not null references public.zc_services(id),
 due_on date not null,
 reminder_band text not null check(reminder_band in ('30','15','7','1','today','overdue')),
 service_title text not null,
 created_at timestamptz not null default now(),
 is_test boolean not null default true check(is_test),
 unique(service_id,due_on,reminder_band)
);
alter table public.zc_renewal_reminders enable row level security;
revoke all on public.zc_renewal_reminders from public,anon,authenticated;
grant select on public.zc_renewal_reminders to authenticated;
create policy zc_renewal_reminders_team on public.zc_renewal_reminders for select to authenticated using(is_test and exists(select 1 from public.zc_staff s where s.user_id=(select auth.uid()) and s.active and s.role in ('owner','admin')));
create index zc_reminders_recent on public.zc_renewal_reminders(created_at desc,id desc);
create index zc_services_renewal_scan on public.zc_services(renews_on) where is_test and status='active';
create function zc_private.scan_renewals() returns integer language plpgsql security definer set search_path='' as $$
declare today date=(now() at time zone 'America/Chicago')::date; added integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zc_staff s where s.user_id=auth.uid() and s.active and s.role in ('owner','admin')) then raise exception 'Unauthorized' using errcode='42501';end if;
 with due as (
 select s.id,s.title,s.renews_on,case when s.renews_on<today then 'overdue' when s.renews_on=today then 'today' when s.renews_on<=today+1 then '1' when s.renews_on<=today+7 then '7' when s.renews_on<=today+15 then '15' else '30' end as bucket
 from public.zc_services s where s.is_test and s.status='active' and s.renews_on<=today+30
 ), created as (
 insert into public.zc_renewal_reminders(service_id,due_on,reminder_band,service_title)
 select id,renews_on,bucket,title from due on conflict(service_id,due_on,reminder_band) do nothing returning id,service_id,reminder_band
 ), notified as (
 insert into public.zc_notifications(recipient_id,audience,kind,source_id,portal_id)
 select st.user_id,'team',case when c.reminder_band='overdue' then 'renewal_overdue' else 'renewal_due' end,c.id,p.id
 from created c join public.zc_services s on s.id=c.service_id left join public.zc_portal_projects p on p.project_id=s.project_id and p.is_test
 cross join public.zc_staff st where st.active and st.role in ('owner','admin')
 on conflict(recipient_id,kind,source_id) do nothing returning id
 )
 select count(*)::int into added from created;
 return added;
end;$$;
revoke all on function zc_private.scan_renewals() from public,anon,authenticated;
grant execute on function zc_private.scan_renewals() to authenticated;
create function public.zc_scan_renewals() returns integer language sql volatile security invoker set search_path='' as $$select zc_private.scan_renewals()$$;
revoke all on function public.zc_scan_renewals() from public,anon,authenticated;
grant execute on function public.zc_scan_renewals() to authenticated;
create view public.zc_renewal_overview with (security_invoker=true) as
select count(*) filter(where status='active' and renews_on < (now() at time zone 'America/Chicago')::date) as overdue,
count(*) filter(where status='active' and renews_on between (now() at time zone 'America/Chicago')::date and (now() at time zone 'America/Chicago')::date+7) as due_7,
count(*) filter(where status='active' and renews_on between (now() at time zone 'America/Chicago')::date and (now() at time zone 'America/Chicago')::date+30) as due_30,
coalesce(sum(renewal_cents) filter(where status='active' and renews_on between (now() at time zone 'America/Chicago')::date and (now() at time zone 'America/Chicago')::date+30),0) as known_cost_30,
count(*) filter(where status='active' and renews_on between (now() at time zone 'America/Chicago')::date and (now() at time zone 'America/Chicago')::date+30 and renewal_cents is null) as unknown_cost_30
from public.zc_services where is_test;
revoke all on public.zc_renewal_overview from public,anon,authenticated;
grant select on public.zc_renewal_overview to authenticated;
commit;
