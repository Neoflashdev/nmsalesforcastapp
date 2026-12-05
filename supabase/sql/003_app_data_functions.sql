-- Phase 5: faster data loading. Run once in the Supabase SQL editor (after 002).
-- Creates three READ-ONLY functions. No table is changed and no row is written.
--
-- Each function returns the same live rows (is_deleted = false) and columns the app
-- already downloads, in one compact JSON value: {"columns": [...], "rows": [[...], ...]}.
-- That replaces 20+ paged requests with one per table and sends each column name once.
-- The app keeps using the old paged download when a function does not exist.
-- `security invoker`: row level security, when enabled later, still applies.

create or replace function public.app_sales_header()
returns json
language sql
stable
security invoker
set search_path = public
as $$
  select json_build_object(
    'columns', json_build_array('id','date','grand_total','subtotal','total_discount','sector','route','bill_number','customer_id','payment_type'),
    'rows', coalesce(json_agg(json_build_array(id, date, grand_total, subtotal, total_discount, sector, route, bill_number, customer_id, payment_type) order by id), '[]'::json)
  )
  from public.sales_header
  where is_deleted = false;
$$;

create or replace function public.app_sales_details()
returns json
language sql
stable
security invoker
set search_path = public
as $$
  select json_build_object(
    'columns', json_build_array('product_id','product_name','quantity','profit','total_price','sales_header_id','customer_id','route_id','unit_price','unit_cost'),
    'rows', coalesce(json_agg(json_build_array(product_id, product_name, quantity, profit, total_price, sales_header_id, customer_id, route_id, unit_price, unit_cost) order by id), '[]'::json)
  )
  from public.sales_details
  where is_deleted = false;
$$;

create or replace function public.app_stocks()
returns json
language sql
stable
security invoker
set search_path = public
as $$
  select json_build_object(
    'columns', json_build_array('product_id','product_name','quantity_balance','quantity_in','unit_cost','unit_price','batch_number','sector','grn_date','created_at'),
    'rows', coalesce(json_agg(json_build_array(product_id, product_name, quantity_balance, quantity_in, unit_cost, unit_price, batch_number, sector, grn_date, created_at) order by id), '[]'::json)
  )
  from public.stocks
  where is_deleted = false;
$$;

grant execute on function public.app_sales_header() to anon, authenticated, service_role;
grant execute on function public.app_sales_details() to anon, authenticated, service_role;
grant execute on function public.app_stocks() to anon, authenticated, service_role;

-- To undo: drop function public.app_sales_header(); drop function public.app_sales_details(); drop function public.app_stocks();
