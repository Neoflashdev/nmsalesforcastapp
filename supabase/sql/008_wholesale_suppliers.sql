-- Purchase Planner: wholesale suppliers and the products bought from each one.
-- New tables only: no existing table, column, row or policy is changed.
-- Run once in the Supabase SQL editor. Safe to run again.
create table if not exists public.wholesale_suppliers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);

create unique index if not exists wholesale_suppliers_name_key
  on public.wholesale_suppliers (lower(btrim(name)));

-- product_id holds products.id as text. No foreign key on purpose, so the
-- products table is not touched and the POS can still edit or delete products.
create table if not exists public.wholesale_supplier_products (
  supplier_id uuid not null references public.wholesale_suppliers (id) on delete cascade,
  product_id  text not null,
  primary key (supplier_id, product_id)
);

alter table public.wholesale_suppliers enable row level security;
alter table public.wholesale_supplier_products enable row level security;
grant select, insert, update, delete on public.wholesale_suppliers to service_role;
grant select, insert, update, delete on public.wholesale_supplier_products to service_role;

-- Rollback (all sellers and their product ticks are lost):
-- drop table if exists public.wholesale_supplier_products;
-- drop table if exists public.wholesale_suppliers;
