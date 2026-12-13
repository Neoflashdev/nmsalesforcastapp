-- Returned (bounced) customer cheques.
-- New table only: no existing table, column, row or policy is changed.
-- A row here means "this cheque bill came back". Money received afterwards is saved in
-- credit_cheque_tracking (paid_amount, is_fully_paid), the same way as credit bills.
create table if not exists public.cheque_returns (
  bill_number   text primary key,
  returned_date date not null,
  created_at    timestamptz not null default now()
);

alter table public.cheque_returns enable row level security;
grant select, insert, update, delete on public.cheque_returns to service_role;

-- Rollback:
-- drop table if exists public.cheque_returns;
