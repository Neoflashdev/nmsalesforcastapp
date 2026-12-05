-- Phase 4: monthly net worth snapshots. Run once in the Supabase SQL editor.
-- Creates one NEW table. No existing table is changed.

create table if not exists public.net_worth_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_date date not null,
  stock_value_pelmadulla numeric(14,2) not null default 0,
  cash_on_hand numeric(14,2) not null default 0,
  bank_1 numeric(14,2) not null default 0,
  bank_2 numeric(14,2) not null default 0,
  ac_account numeric(14,2) not null default 0,
  receivables_credit numeric(14,2) not null default 0,
  receivables_cheques numeric(14,2) not null default 0,
  supplier_credit numeric(14,2) not null default 0,
  lorry_finance_balance numeric(14,2) not null default 0,
  bank_loan_balance numeric(14,2) not null default 0,
  other_assets numeric(14,2) not null default 0,
  other_liabilities numeric(14,2) not null default 0,
  net_worth numeric(14,2) not null,
  notes text,
  -- Owner column so row level security policies can be added later
  owner_id uuid,
  created_at timestamptz not null default now()
);

-- One snapshot per calendar month
create unique index if not exists net_worth_snapshots_month_key
  on public.net_worth_snapshots ((extract(year from snapshot_date)), (extract(month from snapshot_date)));

grant select, insert on public.net_worth_snapshots to anon, authenticated, service_role;

-- Row level security is NOT enabled (security is a later task). When you do it:
-- alter table public.net_worth_snapshots enable row level security;
-- create policy "owner reads" on public.net_worth_snapshots for select to authenticated using (owner_id = auth.uid());
-- create policy "owner inserts" on public.net_worth_snapshots for insert to authenticated with check (owner_id = auth.uid());
