-- Target screen. Run once in the Supabase SQL editor.
-- Creates 2 NEW tables and 4 NEW read-only functions. No existing table, column, index,
-- trigger, policy or row is changed. Safe to run again.

-- ───────────────────────────── New tables ─────────────────────────────

create table if not exists public.monthly_targets (
  id uuid primary key default gen_random_uuid(),
  sector text not null default 'Pelmadulla',
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  sales_target numeric not null check (sales_target >= 0),
  note text null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (sector, month)
);

create table if not exists public.route_day_plan (
  id uuid primary key default gen_random_uuid(),
  sector text not null default 'Pelmadulla',
  plan_date date not null,
  day_type text not null check (day_type in ('route', 'off', 'poya')),
  route_id text null,          -- routes.id, deliberately without a foreign key
  target_value numeric null,
  note text null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (sector, plan_date),
  check ((day_type = 'route' and route_id is not null) or (day_type <> 'route' and route_id is null))
);

-- Row level security on the NEW tables only, with no policies: only the service role can use them.
alter table public.monthly_targets enable row level security;
alter table public.route_day_plan enable row level security;
grant select, insert, update, delete on public.monthly_targets, public.route_day_plan to service_role;

-- ─────────────────────────── Read-only functions ───────────────────────────

-- Visits of a route: bill dates no more than 7 days apart belong to one visit.
-- recency 1 = the latest visit. visit_date = the date with the most bills (tie: earliest).
create or replace function public.get_route_visits(p_route_name text, p_sector text default 'Pelmadulla')
returns table (recency bigint, start_date date, end_date date, visit_date date, visit_total numeric)
language sql
stable
security invoker
set search_path = public
as $$
  with days as (
    select h.date as d, count(*) as bills, sum(round(h.grand_total::numeric, 0)) as total
    from sales_header h
    where h.is_deleted = false and h.sector = p_sector and h.route = p_route_name
    group by h.date
  ),
  marked as (
    select d, bills, total,
           case when d - lag(d) over (order by d) <= 7 then 0 else 1 end as starts_visit
    from days
  ),
  numbered as (
    select d, bills, total, sum(starts_visit) over (order by d) as visit_no
    from marked
  )
  select row_number() over (order by max(d) desc) as recency,
         min(d) as start_date,
         max(d) as end_date,
         (array_agg(d order by bills desc, d))[1] as visit_date,
         sum(total) as visit_total
  from numbered
  group by visit_no
  order by recency;
$$;

-- Customers of a route: billed on it in the last 6 months, plus customers registered to it.
create or replace function public.get_route_customers(p_route_id text, p_sector text default 'Pelmadulla')
returns table (
  customer_id text,
  customer_name text,
  last_bill_date date,
  last_bill_value numeric,
  avg_last3_visits numeric,
  bought_visits integer,
  total_visits_considered integer,
  expected numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  with route as (
    select r.id, r.route_name from routes r
    where r.id = p_route_id and r.sector = p_sector and r.is_deleted = false
  ),
  bills as (
    select h.customer_id as cid, h.customer_name as bill_name, h.date as d,
           round(h.grand_total::numeric, 0) as total
    from sales_header h
    join route on h.route = route.route_name
    where h.is_deleted = false and h.sector = p_sector and h.customer_id is not null
  ),
  last3 as (
    select v.* from route
    cross join lateral get_route_visits(route.route_name, p_sector) v
    where v.recency <= 3
  ),
  members as (
    select b.cid from bills b
    where b.d >= ((now() at time zone 'Asia/Colombo')::date - interval '6 months')::date
    union
    select c.id from customers c
    join route on c.route_id = route.id or c.route_name = route.route_name
    where c.sector = p_sector and c.is_deleted = false
  ),
  per_visit as (
    select m.cid, v.recency, coalesce(sum(b.total), 0) as total, count(b.cid) as bill_count
    from members m
    cross join last3 v
    left join bills b on b.cid = m.cid and b.d between v.start_date and v.end_date
    group by m.cid, v.recency
  ),
  averages as (
    -- every considered visit counts, including those with no purchase (0)
    select cid, avg(total) as avg_total,
           count(*) filter (where bill_count > 0) as bought,
           count(*) as visits
    from per_visit
    group by cid
  ),
  latest as (
    -- last day the customer was billed; several bills on that day are added together
    select distinct on (cid) cid, d, sum(total) as total, max(bill_name) as bill_name
    from bills
    group by cid, d
    order by cid, d desc
  )
  select m.cid,
         coalesce(c.name, l.bill_name, 'Unknown') as customer_name,
         l.d,
         l.total,
         round(coalesce(a.avg_total, 0), 0),
         coalesce(a.bought, 0)::integer,
         coalesce(a.visits, 0)::integer,
         round(coalesce(a.avg_total, 0), 0) as expected
  from members m
  left join customers c on c.id = m.cid
  left join latest l on l.cid = m.cid
  left join averages a on a.cid = m.cid
  order by expected desc, customer_name;
$$;

-- One row per route of the sector.
create or replace function public.get_route_plan_stats(p_sector text default 'Pelmadulla')
returns table (
  route_id text,
  route_name text,
  last_visit_date date,
  last_visit_total numeric,
  last3_avg numeric,
  days_since_last_visit integer,
  customer_count integer,
  suggested_target numeric,
  is_inactive boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  select r.id,
         r.route_name,
         v.last_visit_date,
         v.last_visit_total,
         v.last3_avg,
         ((now() at time zone 'Asia/Colombo')::date - v.last_visit_date)::integer,
         c.customer_count,
         case when v.last_visit_date is null then null else c.suggested end,
         not exists (
           select 1 from sales_header h
           where h.is_deleted = false and h.sector = p_sector and h.route = r.route_name
             and h.date >= ((now() at time zone 'Asia/Colombo')::date - interval '6 months')::date
         )
  from routes r
  left join lateral (
    select max(x.visit_date) filter (where x.recency = 1) as last_visit_date,
           max(x.visit_total) filter (where x.recency = 1) as last_visit_total,
           round(avg(x.visit_total) filter (where x.recency <= 3), 0) as last3_avg
    from get_route_visits(r.route_name, p_sector) x
  ) v on true
  left join lateral (
    select count(*)::integer as customer_count, coalesce(sum(y.expected), 0) as suggested
    from get_route_customers(r.id, p_sector) y
  ) c on true
  where r.sector = p_sector and r.is_deleted = false
  order by r.route_name;
$$;

-- Actual sales per day.
create or replace function public.get_daily_actuals(p_from date, p_to date, p_sector text default 'Pelmadulla')
returns table (sale_date date, bill_count integer, sales_total numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select h.date, count(*)::integer, sum(round(h.grand_total::numeric, 0))
  from sales_header h
  where h.is_deleted = false and h.sector = p_sector and h.date between p_from and p_to
  group by h.date
  order by h.date;
$$;

revoke execute on function public.get_route_visits(text, text) from public, anon, authenticated;
revoke execute on function public.get_route_customers(text, text) from public, anon, authenticated;
revoke execute on function public.get_route_plan_stats(text) from public, anon, authenticated;
revoke execute on function public.get_daily_actuals(date, date, text) from public, anon, authenticated;
grant execute on function public.get_route_visits(text, text) to service_role;
grant execute on function public.get_route_customers(text, text) to service_role;
grant execute on function public.get_route_plan_stats(text) to service_role;
grant execute on function public.get_daily_actuals(date, date, text) to service_role;

-- ─────────────────────────────── ROLLBACK ───────────────────────────────
-- Removes ONLY the objects created above (the saved targets and plans are lost).
-- drop function if exists public.get_daily_actuals(date, date, text);
-- drop function if exists public.get_route_plan_stats(text);
-- drop function if exists public.get_route_customers(text, text);
-- drop function if exists public.get_route_visits(text, text);
-- drop table if exists public.route_day_plan;
-- drop table if exists public.monthly_targets;
