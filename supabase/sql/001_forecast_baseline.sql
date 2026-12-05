-- Run once in the Supabase SQL editor. Only adds two nullable columns to forecast_accuracy.
-- No POS table is touched. The app and the training script work without it.
alter table public.forecast_accuracy
  add column if not exists baseline_qty numeric,
  add column if not exists baseline_mae numeric;
