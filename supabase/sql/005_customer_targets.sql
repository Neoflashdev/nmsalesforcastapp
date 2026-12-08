-- Target screen: keeps the amounts typed per customer for a planned day.
-- Run once in the Supabase SQL editor, after 004. Safe to run again.
-- Adds ONE column to route_day_plan (the app's own table from 004). Nothing else is changed.

alter table public.route_day_plan add column if not exists customer_targets jsonb null;

-- Shape: {"route_id": "<routes.id>", "values": {"<customer id>": 1500}}
-- Only typed amounts are stored; other customers show their average.

-- ROLLBACK (typed customer amounts are lost):
-- alter table public.route_day_plan drop column if exists customer_targets;
