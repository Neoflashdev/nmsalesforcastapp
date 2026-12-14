# Current State

This document captures the current status of implementation, ongoing tasks, future features, and known issues.

---

Completed:
* **Credit Management cheques (2026-12-13, main d07a589):** cheque return with its own tile and tab, part cash on cheque bills, sort and show by cheque date, total outstanding tile. SQL 007 added. Waiting for phone testing. Latest handoff: NEXT_SESSION.md.
* **Phase 5 upgrade (branch upgrade/phase-5):** package renamed nm-sales-forecast; phones loaded only in Credit Management; large tables via read-only SQL functions (supabase/sql/003, fallback: paged download ordered by id); useDashboardData, credit-management and cash-management split into src/hooks, src/services, src/components/credit and src/components/cash. Waiting for phone testing.
* **Phase 4 upgrade (branch upgrade/phase-3):** Net Worth screen, monthly snapshots, trend, KPI. User must run supabase/sql/002_net_worth_snapshots.sql. Waiting for phone testing before Phase 5.
* **Phase 3 upgrade (branch upgrade/phase-3):** Purchase Planner (Reorder tab), Slow Stock Clearance, Shop Recovery and Small Bills screens (header menu), Weekly KPI card. Waiting for phone testing before Phase 4.
* **Phase 2 upgrade:** new calculation rules (merged to main).
* **Phase 1 upgrade (2026-12-05, branch upgrade/phase-1):** retrain/backfill fixes, 12-week baseline, WAPE, accuracy card, method per product, stale-model banner. Waiting for user testing before Phase 2 (calculation logic).
* **Credit & Cheque Management:** Created a custom Credit Management screen accessible via a header hamburger icon. It calculates and displays summaries of credit/cheque customers and values. Supports recording partial payments, clearing credit bills, setting cheque dates, and confirming cheque clearance, backed by a new persistent Supabase tracking table (`credit_cheque_tracking`). Includes zero-latency rendering on first mount by bundling tracking records in initial loaded data, and a robust offline sync queue using `expo-file-system` to queue transactions during network failures, auto-syncing on reconnect.
* **Core Mobile Navigation:** Designed a 5-tab cross-platform layout using Expo Router:
  * **Dashboard:** Real-time KPI summaries, sector selection, and lists of top profitable items and customers.
  * **Order Value:** Live purchase cart supporting custom overrides for batch cost, reorder quantities, and live total calculation.
  * **Reorder suggestions:** Tabular display comparing heuristic suggestions against AI-forecasted recommendations.
  * **Reports:** Graphing module utilizing `react-native-gifted-charts` for a rolling 12-month breakdown of gross sales, returns, and net totals, plus ABC inventory selectors.
  * **Routes:** Route expected demand forecasts, sector-level filters, expected revenue, and bills-per-visit statistics.
* **Calculations Engine:** Built the calculations script in TypeScript ([calculations.ts](file:///e:/nmsalesforcastapp/src/services/calculations.ts)) and Node.js backend to perform identical calculations of 45 metrics (profitability, safety stock, priority scoring, Smart score, etc.).
* **XGBoost Inference Runtime:** Implemented custom decision tree parser in TypeScript ([xgboostPredictor.ts](file:///e:/nmsalesforcastapp/src/services/xgboostPredictor.ts)) allowing the mobile app to execute the model locally without python dependencies.
* **Database & Auth Integration:** Configured the Supabase JS client wrapper using service-role authorization keys for high-performance read-only pagination fetching.
* **Training Pipeline:** Created a Python script ([train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py)) performing rolling target encoding, feature engineering, XGBoost training, storage bucket upload, and tracking metrics.
* **Parity Testing Framework:** Added testing scripts (`generate_test_samples.py` and `test_predictor.js` in `scratch/`) verifying matching prediction scores between Python and TypeScript.
* **Web Prototype Dashboard:** Built Express server proxy (`server.js`) and prototype client frontend (`index.html`) demonstrating performance improvements from server-side calculations.

In Progress:
* **Model Validation:** Comparing XGBoost model forecasts against live sales trends to tune training hyper-parameters (learning rate, tree depth).
* **Memory Setup:** Initializing the long-term Project Memory System directories and populating markdown documents.

Next Tasks:
* **Target screen:** built (route /target). User must run supabase/sql/004_target_screen.sql, then test on a phone.
* **Upgrade:** all 5 phases done; test on phone, run SQL 002 and 003, merge branches.
* **EAS Native Builds:** Compile production builds for Android and iOS using Expo Application Services (EAS Build) configured in `eas.json`.
* **Automate Revisit Reminders:** Design local notifications to alert sales representatives about customers flagged in `customerRevisitAlerts`.

Known Issues:
* **Security (deferred):** service_role key is committed in a public GitHub repo.
* "All" sector view mixes Balangoda stock (kept by user choice).
* **Stale Local Fallbacks:** If the mobile device runs offline, the app falls back to local files ([model.json](file:///e:/nmsalesforcastapp/src/services/model.json) and [model_metadata.json](file:///e:/nmsalesforcastapp/src/services/model_metadata.json)), which may drift from the live database models if the codebase is not compiled regularly.
* **Training Key Dependency:** The training script ([train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py)) requires `SUPABASE_SERVICE_ROLE_KEY` to be loaded in the running environment, otherwise it throws a value error on initialization.
