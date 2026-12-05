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
