# Start here in a new session (handoff, 2026-12-14)

## How to work with this user
- Reply in colloquial Sinhala script, technical terms in English.
- Supabase is the live POS production database. Never change (insert, update, delete, alter):
  `users, stocks, salesman_targets, sales_header, sales_details, routes, return_details, products, customers`.
  Ask before changing any other table. New schema goes in `supabase/sql/` and the user runs it.
- Security (keys, auth, RLS) was set aside by the user for later. Do not change `src/services/supabase.ts` keys unasked.
- Commit or push only when asked. Read https://docs.expo.dev/versions/v54.0.0/ before writing code (AGENTS.md).

## Where things stand
- Branch `main`, pushed up to `d07a589` (cheque returns, part cash, total outstanding tile).
- Memory files updated after that commit are not committed.
- Recent screens: Target (`app/target.tsx`), Demand Forecast (`app/demand-forecast.tsx`),
  Credit Management (`app/credit-management.tsx`, `src/components/credit/`), bar chart on Purchase Planner.

## Waiting on the user
- Make the GitHub repo private (it was public with the service_role key committed), then rotate the key.
- Run `supabase/sql/006_demand_forecast.sql`; Demand Forecast does not work without it. Re-run of 004 and 005 is safe if unsure.
- 008 is run (checked 2026-12-14, 11 sellers). Sellers on Purchase Planner and seller picker on Credit Management > Suppliers: not phone tested.
- Dashboard rebuilt (tabs Overview/Stock/Sales/Money, `src/services/overview.ts`), not phone tested.
  Focus on Pelmadulla; keep All Sectors and Balangoda choices for later use.
- Open: route forecast counts bill lines as visits (`calculations.ts` routeTotals); still shown on the Routes screen.
- UI design "Ceylon green", rounded corners (user's choice, replaces navy): theme + `src/components/ui.tsx`, done for header, menu,
  Dashboard, Purchase Planner. Other screens still to restyle after the user checks on the phone.
- Build APK: expo.dev > Builds > Build from GitHub, ref `main`, Android, profile **preview** (production gives .aab).
- Phone test: cheque return, Partial Cash, total outstanding tile, cheque sort by date, bar chart, Target, Demand Forecast.

- Credit screen freeze fixed (sales analysis no longer recalculated on a cash/payment change) and a lost
  sync-queue write on supplier Pay/Clear fixed (`useCashStore.ts` queueRef). Not phone tested.

## Credit Management rules
- Cheque bill: amount still pending = total - `paid_amount` (cash taken first). Confirm logs only that rest to A/C.
- Returned cheque = row in `cheque_returns` (007). Later payments reuse `credit_cheque_tracking.paid_amount`.
- A confirmed cheque cannot be marked returned. Return marking needs internet; payments queue offline.

## Known limits
- Demand forecast is not clearly better than a simple average (backtest); treat as a guide.
- `workingRate` in `src/services/forecast.ts` is unused: it did worse than the current method.
- Routes "Dimiyawa" and "Thiriwanaketiya To Nivithigala" bill to one generic customer.

## Checks before reporting work
`npx tsc --noEmit`, `npm test`, `python -B tests/test_forecast_eval.py`, and for UI
`CI=1 npx expo export --platform android --output-dir <temp folder>`.
- Savings on Cash Management (owner's own names, no SQL): `src/services/savings.ts`, rows in cash_transactions (category 'Savings' / 'Savings Pot'). Not counted in Net Worth. Not phone tested.
- App name is now NM Dashboard with new icons (assets/*.png). Shows only after a new APK build.
