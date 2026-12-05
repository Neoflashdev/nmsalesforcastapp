# Project Overview: NM Sales Forecast App

NM Stationery operates a distribution business selling stationery products across multiple geographic routes and sectors (e.g., Pelmadulla, Kahawatta). Sales representatives visit retail customers along predefined routes to collect orders. Efficient inventory and demand management are crucial to prevent stockouts of high-demand items and avoid tying up capital in slow-moving or "dead" stock.

The **NM Sales Forecast App** is a specialized demand forecasting and inventory optimization solution designed to help NM Stationery manage purchase orders, track sales, evaluate route performance, and predict customer demands.

---

## 🎯 Primary Goals

1. **Demand Forecasting:** Predict monthly demand for each Product-Route combination using a hybrid forecasting approach (Machine Learning via XGBoost + Heuristic Rule-Based forecasts).
2. **Inventory Optimization:** Calculate real-time stock levels, safety stock, reorder points, and purchase recommendations (Urgent, Soon, Healthy, Dead Stock).
3. **Route & Sector Analytics:** Monitor route visit forecasts, expected revenue, expected profits, and highlight high-performing routes.
4. **Customer Insights:** Generate revisit alerts for customers who are overdue for an order based on their historical ordering frequency.
5. **Interactive Reordering:** Provide a purchase order cart where users can add items, override order quantities, adjust costs, and prepare orders based on AI recommendations.

---

## 🛠️ Technology Stack

The project features a dual-interface architecture consisting of a cross-platform mobile application and a web-based prototype dashboard.

### Frontend / Mobile App
* **Framework:** React Native (Expo SDK ~54.0.34)
* **Routing:** Expo Router (`v6.0.24`)
* **Styling:** Vanilla React Native StyleSheet, utilizing a custom dark/light theme ([theme/index.ts](file:///e:/nmsalesforcastapp/src/theme/index.ts))
* **Visualizations:** `react-native-gifted-charts`, `react-native-svg`
* **Animations:** `moti`, `react-native-reanimated`

### Web Prototype (Proxy & Dashboard)
* **Backend Proxy:** Node.js Express Server ([server.js](file:///e:/nmsalesforcastapp/web-prototype/server.js))
  * Fetches paginated tables from Supabase, aggregates data server-side, and serves computed statistics (~200KB) instead of sending raw data (5MB+) to the client.
* **Frontend:** Vanilla HTML5 + CSS + JavaScript (`index.html`) using charts and interactive sheets for quick prototype visualization.

### Database & Backend Services
* **Database:** Supabase (PostgreSQL)
* **ORM / Client:** `@supabase/supabase-js` (service_role client wrapper for read-only query operations in client frontend).
* **Model Storage:** Supabase Storage (public bucket `ai-models` hosting `model.json` and `model_metadata.json`).

### Machine Learning & Pipeline
* **Model:** XGBoost Regressor (`xgboost` Python library)
* **Training & Automation:** Python script ([train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py))
  * Connects to Supabase REST API via `urllib.request`.
  * Performs feature engineering, target encoding, training, and model evaluation (RMSE, R²).
  * Automatically uploads the model structures to Supabase Storage and records forecast accuracy metrics.
* **In-App Inference:** Custom TypeScript implementation of decision tree traversal ([xgboostPredictor.ts](file:///e:/nmsalesforcastapp/src/services/xgboostPredictor.ts)) that reads JSON-serialized trees and executes client-side predictions offline-first.

---

## 💼 Core Business Logic

The calculations engine ([calculations.ts](file:///e:/nmsalesforcastapp/src/services/calculations.ts)) computes 45 different metrics per product, including:
* **ABC Classification:** Products categorized into **A** (top 70% revenue), **B** (next 20% revenue), and **C** (bottom 10% revenue).
* **Stockout Risk:** Flags products whose current stock is less than their calculated reorder point.
* **Purchase Recommendations:** Computes order quantities based on both heuristics and AI forecasts, taking into account lead times and safety stocks.
* **Dead Stock Value:** Total stock value of products with no sales in the last 90 days.
* **Customer Revisit Alerts:** Identifies retail customers whose days since last order exceeds their average purchase interval by more than 5 days.
