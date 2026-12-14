# Task History

This document logs all completed tasks in the project in reverse chronological order.

---

Date: 2026-06-12
Task: Credit Management Screen and Offline Sync Payments/Clearance Tracking
Summary: Created a new Credit Management screen accessed via a header hamburger icon. Integrated database-driven tracking of credit and cheque overrides backed by a new Supabase table `credit_cheque_tracking`. Built a local persistent offline sync queue (`pending_sync_queue.json`) to hold payments/clearance changes. Implemented zero-latency first-load calculations rendering. Fixed cheque clearance so confirming a cheque writes the full bill amount to the `paid_amount` column and marks the `is_fully_paid` column as `true`. Styled active tab selector buttons to display green with white text when clicked.
Files Created:
- [credit-management.tsx](file:///e:/nmsalesforcastapp/app/credit-management.tsx)
Files Modified:
- [useDashboardData.tsx](file:///e:/nmsalesforcastapp/src/hooks/useDashboardData.tsx)
- [_layout.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/_layout.tsx)
Important Notes: Used `expo-file-system/legacy` for Expo 54 namespace compatibility; created `credit_cheque_tracking` table on Supabase using SQL tool; verified type safety with `npx tsc --noEmit`.

---

Date: 2026-06-12
Task: AI Project Memory System Setup
Summary: Created the permanent memory folder structure and initialized all files describing rules, architecture, context, state, roadmap, and history.
Files Created:
- [AGENT_RULES.md](file:///e:/nmsalesforcastapp/memory/AGENT_RULES.md)
- [START_HERE.md](file:///e:/nmsalesforcastapp/memory/START_HERE.md)
- [PROJECT_OVERVIEW.md](file:///e:/nmsalesforcastapp/memory/PROJECT_OVERVIEW.md)
- [AI_CONTEXT.md](file:///e:/nmsalesforcastapp/memory/AI_CONTEXT.md)
- [ARCHITECTURE.md](file:///e:/nmsalesforcastapp/memory/ARCHITECTURE.md)
- [CURRENT_STATE.md](file:///e:/nmsalesforcastapp/memory/CURRENT_STATE.md)
- [TASK_HISTORY.md](file:///e:/nmsalesforcastapp/memory/TASK_HISTORY.md)
- [DECISIONS.md](file:///e:/nmsalesforcastapp/memory/DECISIONS.md)
- [ROADMAP.md](file:///e:/nmsalesforcastapp/memory/ROADMAP.md)
Files Modified:
None
Important Notes: Initialized memory folder to act as the AI agent permanent context brain.

---

Date: 2026-06-11
Task: XGBoost Model Training and Accuracy Tracking Pipeline
Summary: Created a Python training script to load transactions from Supabase REST API, build rolling target-encoded features, train an XGBoost regressor, dump JSON tree models, upload to Supabase Storage, and update the forecast_accuracy table with actual values and upcoming predictions.
Files Created:
- [train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py)
Files Modified:
None
Important Notes: Validated that model accuracy metrics (MAE, MAPE) are calculated on the 1st of every month automatically for the prior month.

---

Date: 2026-06-10
Task: ML Prediction Parity Verification
Summary: Developed test scripts to verify prediction equivalence between Python's native prediction and the custom TypeScript predictor.
Files Created:
- [generate_test_samples.py](file:///e:/nmsalesforcastapp/scratch/generate_test_samples.py)
- [test_predictor.js](file:///e:/nmsalesforcastapp/scratch/test_predictor.js)
- [test_samples.json](file:///e:/nmsalesforcastapp/scratch/test_samples.json)
Files Modified:
None
Important Notes: Confirmed that TypeScript tree-traversal logic exactly matches python outputs to 4 decimal places.

---

Date: 2026-06-08
Task: React Native Client Inference Setup
Summary: Coded a custom TypeScript interpreter for traversing XGBoost JSON tree models on the device. Included support for missing feature values and fallbacks.
Files Created:
- [xgboostPredictor.ts](file:///e:/nmsalesforcastapp/src/services/xgboostPredictor.ts)
Files Modified:
None
Important Notes: Integrates local JSON fallbacks if fetch requests to Supabase storage fail.

---

Date: 2026-06-06
Task: Calculations Engine Implementation
Summary: Built the core computations engine evaluating 45 different inventory indicators, averages, and smart scores (ABC classes, Smart NM score, safety stocks, etc.) for both the mobile application and the backend proxy.
Files Created:
- [calculations.ts](file:///e:/nmsalesforcastapp/src/services/calculations.ts)
Files Modified:
None
Important Notes: Standardized the formulas for Safety Stock, Reorder Point, and Smart Scores.

---

Date: 2026-06-04
Task: Mobile Dashboard and Reordering Layouts
Summary: Constructed the mobile UI screens using Expo Router, including KPI summaries, interactive reorder tables, reports showing rolling trends, and routes analysis.
Files Created:
- [index.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/index.tsx)
- [ordervalue.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/ordervalue.tsx)
- [reorder.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/reorder.tsx)
- [reports.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/reports.tsx)
- [routes.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/routes.tsx)
- [_layout.tsx](file:///e:/nmsalesforcastapp/app/(tabs)/_layout.tsx)
Files Modified:
- [package.json](file:///e:/nmsalesforcastapp/package.json)
- [app.json](file:///e:/nmsalesforcastapp/app.json)
Important Notes: Used Gifted Charts for rendering the 12-month reports history.

---

Date: 2026-06-02
Task: Web Prototype Dashboard Proxy
Summary: Built a backend Express proxy server and frontend prototype page fetching data from Supabase and running server-side calculations to keep client payloads lightweight.
Files Created:
- [server.js](file:///e:/nmsalesforcastapp/web-prototype/server.js)
- [index.html](file:///e:/nmsalesforcastapp/web-prototype/index.html)
Files Modified:
None
Important Notes: Confirmed that client payload size dropped from 5MB+ to ~200KB.

---

Date: 2026-12-05
Task: Phase 1 - retraining pipeline fix and honest accuracy measurement
Summary: Fixed actuals backfill (partial upsert was rejected and errors swallowed; 1000-row limit), all missing months now filled, baseline and WAPE added, app shows accuracy, method per product and a stale-model banner (> 40 days).
Files Created:
- scratch/forecast_eval.py, src/services/forecast.ts, src/components/ForecastAccuracyCard.tsx, supabase/sql/001_forecast_baseline.sql, tests/
Files Modified:
- .github/workflows/retrain.yml, requirements.txt, scratch/train_xgboost.py, src/hooks/useDashboardData.tsx, app/(tabs)/index.tsx, app/(tabs)/reorder.tsx, package.json, .gitignore
Important Notes: Not yet tested on a phone. User must push, merge to main, enable the workflow and run it. Security issue (service_role key in a public repo) is deferred by the user.

Phase 1 measurement (2026-12-05, months 2026-07..10, read-only): AI WAPE 75%, 12-week baseline 121% (99% if stock-out days are counted). The stock-out exclusion makes the baseline over-forecast; revisit in Phase 2.

---

Date: 2026-12-05
Task: Cap stock-out uplift in the baseline
Summary: Added MAX_STOCKOUT_UPLIFT = 1.25. Measured baseline WAPE 107.1% (AI 75.2%), total forecast/actual 1.46.
Files Modified:
- src/services/forecast.ts, scratch/forecast_eval.py, tests/, memory/DECISIONS.md
Important Notes: Remaining over-forecast is not mainly from stock-outs.

---

Date: 2026-12-05
Task: Phase 2 - calculation logic
Summary: Implemented the new demand, ABC, FSN, order, status, season and GMROI rules; removed unused metrics (overallAvgMonthly, monthlyValues, last5RouteAvg, growth3m, avgQtyPerCustomer, avgQtyPerBill, noSaleDays, profitPerRoute, profitPerCustomer, fast/slowMovingScore, routeForecast, purchaseRec, aiOrderQty, aiPurchaseRec, aiStatus, stockTurnover).
Files Created:
- src/services/inventory.ts, tests/inventory.test.js
Files Modified:
- src/services/calculations.ts, src/services/forecast.ts, src/hooks/useDashboardData.tsx, app/(tabs)/index.tsx, reorder.tsx, reports.tsx, package.json
Important Notes: Pelmadulla data check (before AI override): items to order 152 -> 87, order value Rs 275k -> 362k. 135 of 340 products carry a season flag for the Dec-Jan window. Not yet tested on a phone.

---

Date: 2026-12-05
Task: Phase 3 - new and improved screens
Summary: Purchase Planner, three new screens, Weekly KPI card; customerRevisitAlerts now shares orderGap with Shop Recovery. Net worth shows a dash until Phase 4.
Files Created:
- src/services/shops.ts, src/hooks/useShops.ts, src/components/Screen.tsx, src/components/KpiCard.tsx, app/slow-stock.tsx, app/shop-recovery.tsx, app/small-bills.tsx, tests/shops.test.js
Files Modified:
- app/(tabs)/reorder.tsx, index.tsx, _layout.tsx, src/hooks/useDashboardData.tsx, package.json
Important Notes: tsc, npm test and Android bundle export pass. Not yet tested on a phone.

---

Date: 2026-12-05
Task: Phase 4 - net worth snapshots
Summary: SQL file, Net Worth screen, trend chart, KPI card value. The app shows a "run the SQL file" message until the table exists.
Files Created:
- supabase/sql/002_net_worth_snapshots.sql, src/services/netWorth.ts, src/hooks/useNetWorth.ts, app/net-worth.tsx, tests/netWorth.test.js
Files Modified:
- src/hooks/useDashboardData.tsx, src/components/KpiCard.tsx, Screen.tsx, app/(tabs)/_layout.tsx, package.json
Important Notes: tsc, npm test and Android bundle export pass. Saving not tested (production table not created yet); not tested on a phone.

---

Date: 2026-12-05
Task: Phase 5 - data loading and code health
Summary: Package rename; phone only in Credit Management; SQL functions with fallback (fallback now ordered by id: verified the same 3372 / 22525 / 2488 rows as before); split of useDashboardData (1951 -> 572 lines), credit-management (2664 -> 750), cash-management (4773 -> 1114). Moved code checked line by line by script.
Files Created:
- supabase/sql/003_app_data_functions.sql, src/services/{dataLoader,compact,dashboardHelpers,customerMetrics,routeForecasts,ledger}.ts, src/hooks/{dashboardTypes,storageFiles,useOrderCart,useCashStore,useCreditStore,useCustomerPhones}.ts, src/components/credit/*, src/components/cash/*, tests/{compact,ledger}.test.js
Important Notes: tsc, npm test and Android bundle export pass. Cash and credit screens not tested on a phone.

---

Date: 2026-12-07
Task: Target screen (monthly sales target and route day plan)
Summary: Menu item, month view, route picker, route customers, targets, actual vs target on past days.
Files Created:
- supabase/sql/004_target_screen.sql, app/target.tsx, src/components/target/*, src/hooks/useTargets.ts, src/services/targets.ts, tests/targets.test.js
Files Modified:
- app/(tabs)/_layout.tsx, package.json
Important Notes: tsc, npm test and Android bundle export pass. SQL file not executed; saving and reload not tested; not tested on a phone. Routes "Dimiyawa" and "Thiriwanaketiya To Nivithigala" bill everything to one customer, so they list one customer.

---

Date: 2026-12-07
Task: Target screen follow-ups
Summary: Last bill = total of that day's bills; fixed route picker option text; editable amount per customer (default = average), saved in route_day_plan.customer_targets.
Files Created:
- supabase/sql/005_customer_targets.sql (user runs it)
Important Notes: tsc, tests and Android bundle pass. Not tested on a phone.

---

Date: 2026-12-07
Task: Target screen: day-off move/pull back, Poya days, summary
Summary: Customer count on day card, light red Sundays, planned sales to date, gap to date (actual - plan), working days plan/actual (actual = days with bills).
Important Notes: tsc, tests and Android bundle pass. Not tested on a phone.


---

Date: 2026-12-07
Task: Demand Forecast screen (Phase 4)
Files Created:
- supabase/sql/006_demand_forecast.sql, app/demand-forecast.tsx, src/components/demand/*, src/hooks/useDemand.ts, src/services/demand.ts, tests/demand.test.js
Files Modified:
- app/(tabs)/_layout.tsx, package.json
Important Notes: tsc, tests, Android bundle pass. SQL file not executed. Not tested on a phone.

---

Date: 2026-12-13
Task: Cheque returns and part cash on cheque bills
Summary: Returned cheque marking with partial/full collection; Partial Cash on cheque bills; cheque customers sorted by nearest date; total outstanding tile; fixed double ledger entry on cheque confirm and bank/A/C payments not counting in balances. Pushed to main (d07a589).
Files Created:
- supabase/sql/007_cheque_returns.sql, src/services/dbErrors.ts
Files Modified:
- app/credit-management.tsx, src/components/credit/*, src/hooks/*, src/services/ledger.ts, src/services/netWorth.ts, tests
Important Notes: tsc, tests, Android bundle pass. Not tested on a phone.
