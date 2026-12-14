# Decisions

This document records the major technical, architectural, and design choices made in the project.

---

Date: 2026-06-02
Decision: Aggregate Calculations on Server Proxy for Web Prototype
Reason: Fetching the raw PostgreSQL tables (sales details, returns, headers) in the browser exceeded 5MB. Running the 45 metrics calculation engine inside a client-side loop resulted in UI lag and slow dashboard rendering.
Impact: Created [server.js](file:///e:/nmsalesforcastapp/web-prototype/server.js) to query Supabase, compute aggregate metrics, and send a consolidated 200KB payload to [index.html](file:///e:/nmsalesforcastapp/web-prototype/index.html).

---

Date: 2026-06-04
Decision: Pure TypeScript XGBoost Tree Traversal Engine
Reason: Sales representatives need to estimate customer demand and generate orders while visiting remote locations without cellular reception. Routing predictions through a Python API server was not feasible due to offline requirements.
Impact: Serialized XGBoost booster trees to JSON structure during training. Wrote custom recursive tree-navigation parser in [xgboostPredictor.ts](file:///e:/nmsalesforcastapp/src/services/xgboostPredictor.ts) to execute local forecasts.

---

Date: 2026-06-05
Decision: Target Encoding for High-Cardinality Category IDs
Reason: Product IDs and Route IDs have hundreds of distinct values. One-hot encoding these categories creates wide, sparse input feature arrays, increasing model training durations and computational overhead.
Impact: Encoded IDs using historical average monthly sales of the respective product/route, storing these mappings inside `model_metadata.json` for client lookup.

---

Date: 2026-06-08
Decision: Dynamic Model Loading with Offline Fallbacks
Reason: Ensure the mobile app applies the latest trained weights uploaded on the 1st of the month, without requiring users to wait for App Store or Google Play Store updates.
Impact: Configured `loadModelDynamically` to fetch the model from Supabase Storage with a 6-second timeout limit. If it times out or fails, the app uses bundled local assets ([model.json](file:///e:/nmsalesforcastapp/src/services/model.json)).

---

Date: 2026-06-11
Decision: Historical Apportionment of Returns by Sales Share
Reason: The database registers return details at the product level, whereas the demand forecasting model requires data at the (Product, Route) level. Apportioning returns equally would skew results on routes with low sales volume.
Impact: Modified [train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py) and [calculations.ts](file:///e:/nmsalesforcastapp/src/services/calculations.ts) to scale product returns proportionally by the route's gross sales share during feature calculation.

---

Date: 2026-12-05
Decision: Supabase is the live POS database. Never modify users, stocks, salesman_targets, sales_header, sales_details, routes, return_details, products, customers. Ask before changing any other table. Schema changes are SQL files in supabase/sql/ that the user runs.
Reason: User instruction.
Impact: The app and scripts must work before any SQL file is run.

---

Date: 2026-12-05
Decision: A product uses the AI forecast only if its WAPE beat a 12-week average baseline (stock-out days excluded) over its last 3 finished prediction months, with at least 2 months. Otherwise the baseline is used.
Reason: Measure the model honestly.
Impact: Logic lives in src/services/forecast.ts and scratch/forecast_eval.py (keep in sync). Past predictions 2026-07..10 were made one month ahead; their baseline uses the same as-of date.

---

Date: 2026-12-05
Decision: Training forecasts the current month when run on day 1-7 (otherwise next month), trains only on complete months, Pelmadulla only, excluding deleted rows. A weekly keepalive job re-enables the scheduled workflow.
Reason: Runs on the 1st were predicting a month too far ahead; GitHub disabled the schedule for inactivity.
Impact: .github/workflows/retrain.yml, scratch/train_xgboost.py. `--dry-run` reads only.

---

Date: 2026-12-05
Decision: Excluding stock-out days may raise the baseline rate by at most 1.25x over the all-days average (MAX_STOCKOUT_UPLIFT).
Reason: User chose a cap. Uncapped, the baseline WAPE was 121% (Jul-Oct 2026); at 1.25x it is 107%; with no exclusion 99%.
Impact: src/services/forecast.ts and scratch/forecast_eval.py. Phase 2 daily demand should use the same cap.

---

Date: 2026-12-05
Decision: Phase 2 calculation rules (rules and constants in src/services/inventory.ts): demand from last 12 weeks (stock-out excluded, 1.25x cap); ABC by 12-month profit 80/15/5; FSN over 26 weeks; order rules by class; statuses dead > overstock > urgent > soon > healthy; season = last year's next-4-weeks sales > 1.2x current demand; minimum pack = median qty per bill line; AI demand used for ordering only where it beat the baseline. The "All Sectors" button stays unchanged.
Reason: Approved by the user.
Impact: Replaces the revenue ABC, whole-history daily average, stock turnover and fixed qty thresholds. Supersedes the formulas in ARCHITECTURE.md sections 1-2. web-prototype/ still uses the old rules.

---

Date: 2026-12-05
Decision: Phase 3 screen rules (SHOP_RULES in src/services/shops.ts): recovery = no bill for 45+ days (45-120, over 120); small bill = under 10 lines; bill value dropping = last 3 bills more than 20% below the 3 before (6+ bills needed); KPI month figures are month-to-date against the same days of last month; shops and A-Fast cover compare with 7 days ago. The cover history is kept in a file on the phone (no database change). Screens follow the selected sector.
Reason: Plan approved by the user.
Impact: New routes /slow-stock, /shop-recovery, /small-bills.

---

Date: 2026-12-05
Decision: Net worth = Pelmadulla stock at cost + unpaid credit + unconfirmed cheques + cash, both banks, A/C account + other assets - (supplier credit/cheques + lorry + bank loan + other liabilities). "Profit management" is not counted. Auto values can be overwritten before saving. One snapshot per month, insert only. Old capital_calculator rows are only read, for the trend chart.
Reason: Plan approved by the user.
Impact: New table net_worth_snapshots (supabase/sql/002), RLS not enabled; route /net-worth.

---

Date: 2026-12-05
Decision: Phase 5 data loading uses read-only SQL functions returning the same raw columns in a compact {columns, rows} JSON (not aggregated views), because ABC, FSN, minimum pack, shop recovery and small bills need bill lines. Phones are fetched only by Credit Management. Large-file split moves code unchanged and passes values as props; app.json name was left as is (only package.json renamed).
Reason: Approved by the user.
Impact: supabase/sql/003_app_data_functions.sql; src/services/dataLoader.ts, compact.ts.

---

Date: 2026-12-07
Decision: Target screen uses its own tables monthly_targets and route_day_plan (salesman_targets belongs to the POS app and is not used). A route's customers come from bills (last 6 months) plus registered customers; bill dates up to 7 days apart are one visit; a visit without a purchase counts as 0. Pelmadulla only.
Reason: User's task specification.
Impact: supabase/sql/004_target_screen.sql (RLS without policies on the new tables, functions for service_role only). If the app moves to the anon key, policies and grants are needed.

---

Date: 2026-12-07
Decision: Marking a planned route day as off/poya offers to move that route and the following ones to the next working days of the same month. Off/poya days are skipped, an empty day ends the move, the route left without a day is dropped (never moved to next month).
Reason: User request.
Impact: shiftRoutes in src/services/targets.ts; one bulk upsert to route_day_plan.

---

Date: 2026-12-07
Decision: Poya days come from Google's public Sri Lanka holiday calendar (ICS, no key). They are shown as off when nothing is saved for the date; nothing is written to the database for them; 'Day after ... Poya' is not counted. Choosing the next planned route on an off day offers to pull the later routes back.
Reason: User asked for automatic Poya days and the reverse of the day-off move.
Impact: src/hooks/usePoyaDays.ts; parsePoyaDays, withPoya, pullRoutes in src/services/targets.ts.

---

Date: 2026-12-07
Decision: An actual working day needs bills from at least 3 different customers on the planned route; on a day with no planned route, on any one route.
Reason: User rule (3 customers for that route). The no-plan fallback was chosen by the assistant.
Impact: Routes that bill everything to one customer never reach 3.


---

Date: 2026-12-07
Decision: Demand Forecast uses a transparent method (average of last 3 visits per planned route, variance of last 6, z = 1.67), not XGBoost. Each planned day counts as one visit. Naive baseline = whole-sector sales of the product in the previous same-length period.
Reason: User specification; z calibrated by backtest.
Impact: supabase/sql/006_demand_forecast.sql. Backtest 2026-12-07, 14-day windows: WAPE 83.9%, naive 82.1%, bias +12%, coverage 80% - not better than naive at this length.


---

Date: 2026-12-08
Decision: The per-working-day baseline was NOT shipped. Rolling 21-day backtest on Fast items (45 weekly cutoffs): OLD calendar WAPE 65.5% bias +19%, NEW working-day WAPE 74.1% bias +30%.
Reason: User's rule: do not ship if NEW is worse. Months with many sales in few worked days (April 2026) inflate the later working-day rate.
Impact: App behaviour unchanged. workingRate (forecast.ts) and working_rate / rolling_backtest (scratch/forecast_eval.py) exist but nothing in the app uses them.

---

Date: 2026-12-13
Decision: A returned cheque is a row in the new table cheque_returns. Money received uses credit_cheque_tracking.paid_amount, both for the cash part of a cheque bill and for collecting a returned cheque. Cheque pending = total - paid_amount.
Reason: User asked for return marking and part cash; a new table avoids altering existing ones.
Impact: supabase/sql/007_cheque_returns.sql; ledger.ts and netWorth.ts use the remaining amount.
