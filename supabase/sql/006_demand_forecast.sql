-- Demand Forecast screen. Run once in the Supabase SQL editor, after 004.
-- Creates ONLY new read-only functions. No table, column, index, trigger, policy or row is changed.
-- Safe to run again. Does not use forecast_accuracy or any XGBoost output.
--
-- A "visit" is the same as in 004 (get_route_visits): bill dates of a route no more than 7 days
-- apart; visit_date = the date with the most bills (tie: earliest).
--
-- TODO (later phase): stock-out adjustment. A visit where a product was out of stock is counted as 0.
-- TODO (later phase): seasonality. Every visit weighs the same, whatever the time of year.

-- ───────────────────────────── Core calculation ─────────────────────────────
-- One "entry" is one planned visit: a route name and the date before which history may be used.
-- Everything (forecast, drill-down, backtest) goes through this function.
--   mean_rp  average quantity over the last 3 visits (visits without the product count as 0)
--   var_rp   sample variance over the last up to 6 visits (mean_rp^2 if there is only 1 visit)
--   q1..q3   quantity in the latest, 2nd and 3rd latest visit
-- An entry with history also gets one row with product_id null; an entry without any has no row.
create or replace function public.get_demand_entry_stats(p_routes text[], p_befores date[], p_sector text default 'Pelmadulla')
returns table (entry integer, product_id text, visits3 integer, mean_rp numeric, var_rp numeric, sold3 integer, q1 numeric, q2 numeric, q3 numeric)
language sql
stable
security invoker
set search_path = public
as $$
  with entries as (
    select e.ord::integer as entry, e.route, e.before_date
    from unnest(p_routes, p_befores) with ordinality as e(route, before_date, ord)
  ),
  days as (
    select h.route, h.date as d, count(*) as bills
    from sales_header h
    where h.is_deleted = false and h.sector = p_sector and h.route = any (p_routes)
    group by h.route, h.date
  ),
  marked as (
    select route, d, bills,
           case when d - lag(d) over (partition by route order by d) <= 7 then 0 else 1 end as starts_visit
    from days
  ),
  numbered as (
    select route, d, bills, sum(starts_visit) over (partition by route order by d) as visit_no
    from marked
  ),
  -- strictly before the entry's date: nothing later can reach the prediction
  entry_days as (
    select e.entry, n.route, n.visit_no, n.d
    from entries e
    join numbered n on n.route = e.route and n.d < e.before_date
  ),
  recent as (
    select x.entry, x.visit_no, x.recency
    from (
      select v.entry, v.visit_no, row_number() over (partition by v.entry order by v.visit_no desc) as recency
      from (select distinct ed.entry, ed.visit_no from entry_days ed) v
    ) x
    where x.recency <= 6
  ),
  history as (
    select r.entry, count(*) filter (where r.recency <= 3)::integer as v3, count(*)::integer as v6
    from recent r
    group by r.entry
  ),
  lines as (
    select h.route, h.date as d, sd.product_id as pid, sum(sd.quantity)::numeric as qty
    from sales_header h
    join sales_details sd on sd.sales_header_id = h.id and sd.is_deleted = false
    join products p on p.id = sd.product_id and p.is_deleted = false and coalesce(p.disable, 0) = 0
    where h.is_deleted = false and h.sector = p_sector and h.route = any (p_routes)
    group by h.route, h.date, sd.product_id
  ),
  per_visit as (
    select r.entry, r.recency, l.pid, sum(l.qty) as qty
    from recent r
    join entry_days ed on ed.entry = r.entry and ed.visit_no = r.visit_no
    join lines l on l.route = ed.route and l.d = ed.d
    group by r.entry, r.recency, l.pid
  ),
  agg as (
    select v.entry, v.pid,
           coalesce(sum(v.qty) filter (where v.recency <= 3), 0) as s3,
           sum(v.qty) as s6,
           sum(v.qty * v.qty) as sq6,
           count(*) filter (where v.recency <= 3 and v.qty > 0)::integer as sold,
           coalesce(sum(v.qty) filter (where v.recency = 1), 0) as a1,
           coalesce(sum(v.qty) filter (where v.recency = 2), 0) as a2,
           coalesce(sum(v.qty) filter (where v.recency = 3), 0) as a3
    from per_visit v
    group by v.entry, v.pid
  )
  select a.entry, a.pid, h.v3,
         a.s3 / h.v3,
         case when h.v6 < 2 then power(a.s3 / h.v3, 2)
              else greatest(0, (a.sq6 - a.s6 * a.s6 / h.v6) / (h.v6 - 1)) end,
         a.sold, a.a1, a.a2, a.a3
  from agg a
  join history h on h.entry = a.entry
  union all
  select h.entry, null, h.v3, 0, 0, 0, 0, 0, 0
  from history h;
$$;

-- ───────────────────────── Planned visits of a horizon ─────────────────────────
create or replace function public.get_forecast_routes(p_from date, p_to date, p_sector text default 'Pelmadulla')
returns table (plan_date date, route_id text, route_name text, visits_used integer)
language sql
stable
security invoker
set search_path = public
as $$
  with planned as (
    select row_number() over (order by p.plan_date)::integer as entry, p.plan_date as pd, p.route_id as rid, r.route_name as rname
    from route_day_plan p
    left join routes r on r.id = p.route_id and r.sector = p_sector and r.is_deleted = false
    where p.sector = p_sector and p.day_type = 'route' and p.plan_date between p_from and p_to
  ),
  stats as (
    select * from get_demand_entry_stats(
      (select array_agg(rname order by entry) from planned),
      (select array_agg(p_from order by entry) from planned),
      p_sector)
  )
  select pl.pd, pl.rid, pl.rname, coalesce(s.visits3, 0)
  from planned pl
  left join stats s on s.entry = pl.entry and s.product_id is null
  order by pl.pd;
$$;

-- ───────────────────────────── Product forecast ─────────────────────────────
-- p_z = 1.67: calibrated on 14-day backtest windows so that about 80% of actual product totals
-- fall inside [low, high].
create or replace function public.get_demand_forecast(p_from date, p_to date, p_sector text default 'Pelmadulla', p_z numeric default 1.67)
returns table (
  product_id text, product_name text, likely numeric, low numeric, high numeric,
  likely_value numeric, likely_profit numeric,
  routes_used integer, routes_without_history integer, weak_data boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  with planned as (
    select row_number() over (order by p.plan_date)::integer as entry, r.route_name as rname
    from route_day_plan p
    left join routes r on r.id = p.route_id and r.sector = p_sector and r.is_deleted = false
    where p.sector = p_sector and p.day_type = 'route' and p.plan_date between p_from and p_to
  ),
  stats as (
    select * from get_demand_entry_stats(
      (select array_agg(rname order by entry) from planned),
      (select array_agg(p_from order by entry) from planned),
      p_sector)
  ),
  missing as (
    select (select count(*) from planned) - (select count(*) from stats s where s.product_id is null) as n
  ),
  totals as (
    select s.product_id as pid,
           sum(s.mean_rp) as total,
           sqrt(sum(s.var_rp)) as sd,
           count(*) filter (where s.mean_rp > 0) as used,
           count(*) filter (where s.mean_rp > 0 and s.sold3 < 2) as thin
    from stats s
    where s.product_id is not null
    group by s.product_id
  )
  select t.pid,
         pr.name,
         round(t.total, 4),
         round(greatest(0, t.total - p_z * t.sd), 2),
         round(t.total + p_z * t.sd, 2),
         round(t.total * pr.selling_price, 2),
         round(t.total * (pr.selling_price - pr.cost_price), 2) as profit,
         t.used::integer,
         m.n::integer,
         -- weak: on most of the routes that contribute, it sold in fewer than 2 of the last 3 visits
         (t.used = 0 or t.thin * 2 > t.used)
  from totals t
  join products pr on pr.id = t.pid
  cross join missing m
  order by profit desc nulls last, pr.name;
$$;

-- ───────────────────────────── Drill-down by route ─────────────────────────────
-- last_qty: quantities of the last (up to 3) visits, latest first.
create or replace function public.get_demand_forecast_by_route(p_from date, p_to date, p_product_id text, p_sector text default 'Pelmadulla')
returns table (plan_date date, route_name text, visits_used integer, mean_rp numeric, last_qty numeric[])
language sql
stable
security invoker
set search_path = public
as $$
  with planned as (
    select row_number() over (order by p.plan_date)::integer as entry, p.plan_date as pd, r.route_name as rname
    from route_day_plan p
    left join routes r on r.id = p.route_id and r.sector = p_sector and r.is_deleted = false
    where p.sector = p_sector and p.day_type = 'route' and p.plan_date between p_from and p_to
  ),
  stats as (
    select * from get_demand_entry_stats(
      (select array_agg(rname order by entry) from planned),
      (select array_agg(p_from order by entry) from planned),
      p_sector)
  )
  select pl.pd,
         pl.rname,
         coalesce(h.visits3, 0),
         round(coalesce(s.mean_rp, 0), 4),
         (array[coalesce(s.q1, 0), coalesce(s.q2, 0), coalesce(s.q3, 0)])[1:coalesce(h.visits3, 0)]
  from planned pl
  left join stats h on h.entry = pl.entry and h.product_id is null
  left join stats s on s.entry = pl.entry and s.product_id = p_product_id
  order by pl.pd;
$$;

-- ───────────────────────────────── Backtest ─────────────────────────────────
-- For every past window (a new one each 7 days) the routes actually visited in it are the "plan";
-- the prediction only sees bills dated before the window starts (get_demand_entry_stats).
-- One row per window, then one overall row with window_start null. Ratios are fractions (0.5 = 50%).
--   wape / bias / coverage : product totals of the planned routes
--   naive_wape             : "same as the whole sector's sales of the product in the previous period"
--   route_product_wape     : the same prediction judged route by route, for reference
create or replace function public.get_forecast_backtest(
  p_months integer default 4, p_window_days integer default 14,
  p_sector text default 'Pelmadulla', p_z numeric default 1.67)
returns table (
  window_start date, window_end date, planned_visits integer, products integer,
  predicted_qty numeric, actual_qty numeric, wape numeric, bias numeric, coverage numeric,
  naive_wape numeric, route_product_wape numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  with today as (select (now() at time zone 'Asia/Colombo')::date as t),
  windows as (
    select g::date as s, g::date + p_window_days - 1 as e
    from today, generate_series(
      (today.t - make_interval(months => p_months))::date::timestamp,
      (today.t - p_window_days)::timestamp,
      interval '7 days') as g
  ),
  days as (
    select h.route, h.date as d, count(*) as bills
    from sales_header h
    where h.is_deleted = false and h.sector = p_sector and h.route is not null
    group by h.route, h.date
  ),
  marked as (
    select route, d, bills,
           case when d - lag(d) over (partition by route order by d) <= 7 then 0 else 1 end as starts_visit
    from days
  ),
  numbered as (
    select route, d, bills, sum(starts_visit) over (partition by route order by d) as visit_no
    from marked
  ),
  visits as (
    select route, (array_agg(d order by bills desc, d))[1] as visit_date
    from numbered
    group by route, visit_no
  ),
  entries as (
    select row_number() over (order by w.s, v.visit_date, v.route)::integer as entry, w.s, w.e, v.route
    from windows w
    join visits v on v.visit_date between w.s and w.e
  ),
  stats as (
    select * from get_demand_entry_stats(
      (select array_agg(route order by entry) from entries),
      (select array_agg(s order by entry) from entries),
      p_sector)
  ),
  lines as (
    select h.route, h.date as d, sd.product_id as pid, sum(sd.quantity)::numeric as qty
    from sales_header h
    join sales_details sd on sd.sales_header_id = h.id and sd.is_deleted = false
    join products p on p.id = sd.product_id and p.is_deleted = false and coalesce(p.disable, 0) = 0
    where h.is_deleted = false and h.sector = p_sector
    group by h.route, h.date, sd.product_id
  ),
  predicted as (
    select en.s, st.product_id as pid, sum(st.mean_rp) as likely, sqrt(sum(st.var_rp)) as sd
    from stats st
    join entries en on en.entry = st.entry
    where st.product_id is not null
    group by en.s, st.product_id
  ),
  actual_by_route as (
    select w.s, w.route, l.pid, sum(l.qty) as qty
    from (select distinct s, e, route from entries) w
    join lines l on l.route = w.route and l.d between w.s and w.e
    group by w.s, w.route, l.pid
  ),
  actual as (select s, pid, sum(qty) as qty from actual_by_route group by s, pid),
  naive as (
    select w.s, l.pid, sum(l.qty) as qty
    from windows w
    join lines l on l.d between w.s - p_window_days and w.s - 1
    group by w.s, l.pid
  ),
  joined as (
    select s, pid,
           coalesce(predicted.likely, 0) as likely,
           coalesce(predicted.sd, 0) as sd,
           coalesce(actual.qty, 0) as act,
           coalesce(naive.qty, 0) as nai
    from predicted
    full join actual using (s, pid)
    full join naive using (s, pid)
  ),
  route_level as (
    select s, sum(abs(coalesce(p.qty, 0) - coalesce(a.qty, 0))) as err, sum(coalesce(a.qty, 0)) as act
    from (
      select en.s, en.route, st.product_id as pid, sum(st.mean_rp) as qty
      from stats st
      join entries en on en.entry = st.entry
      where st.product_id is not null
      group by en.s, en.route, st.product_id
    ) p
    full join actual_by_route a using (s, route, pid)
    group by s
  ),
  per_window as (
    select j.s,
           count(*) filter (where j.likely > 0 or j.act > 0) as n_products,
           sum(j.likely) as likely,
           sum(j.act) as act,
           sum(abs(j.likely - j.act)) as err,
           sum(abs(j.nai - j.act)) as naive_err,
           count(*) filter (where (j.likely > 0 or j.act > 0)
             and j.act between greatest(0, j.likely - p_z * j.sd) and j.likely + p_z * j.sd) as hits
    from joined j
    group by j.s
  ),
  scored as (
    select w.s, w.e,
           (select count(*) from entries en where en.s = w.s) as n_visits,
           pw.n_products, pw.likely, pw.act, pw.err, pw.naive_err, pw.hits,
           rl.err as route_err, rl.act as route_act
    from windows w
    join per_window pw on pw.s = w.s
    left join route_level rl on rl.s = w.s
  )
  select s,
         case when s is null then null else max(e) end,
         sum(n_visits)::integer,
         sum(n_products)::integer,
         round(sum(likely), 0),
         round(sum(act), 0),
         round(sum(err) / nullif(sum(act), 0), 4),
         round((sum(likely) - sum(act)) / nullif(sum(act), 0), 4),
         round(sum(hits)::numeric / nullif(sum(n_products), 0), 4),
         round(sum(naive_err) / nullif(sum(act), 0), 4),
         round(sum(route_err) / nullif(sum(route_act), 0), 4)
  from scored
  group by grouping sets ((s), ())
  order by s nulls last;
$$;

revoke execute on function public.get_demand_entry_stats(text[], date[], text) from public, anon, authenticated;
revoke execute on function public.get_forecast_routes(date, date, text) from public, anon, authenticated;
revoke execute on function public.get_demand_forecast(date, date, text, numeric) from public, anon, authenticated;
revoke execute on function public.get_demand_forecast_by_route(date, date, text, text) from public, anon, authenticated;
revoke execute on function public.get_forecast_backtest(integer, integer, text, numeric) from public, anon, authenticated;
grant execute on function public.get_demand_entry_stats(text[], date[], text) to service_role;
grant execute on function public.get_forecast_routes(date, date, text) to service_role;
grant execute on function public.get_demand_forecast(date, date, text, numeric) to service_role;
grant execute on function public.get_demand_forecast_by_route(date, date, text, text) to service_role;
grant execute on function public.get_forecast_backtest(integer, integer, text, numeric) to service_role;

-- ─────────────────────────────── ROLLBACK ───────────────────────────────
-- Removes ONLY the functions created above (no data is involved).
-- drop function if exists public.get_forecast_backtest(integer, integer, text, numeric);
-- drop function if exists public.get_demand_forecast_by_route(date, date, text, text);
-- drop function if exists public.get_demand_forecast(date, date, text, numeric);
-- drop function if exists public.get_forecast_routes(date, date, text);
-- drop function if exists public.get_demand_entry_stats(text[], date[], text);
