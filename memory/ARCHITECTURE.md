# Technical Architecture & System Design

This document details the codebase layout, database schema, data flow, and calculation formulas used in the NM Sales Forecast App.

---

## 🏛️ System Architecture

The application comprises three core components:

```mermaid
graph TD
    subgraph Supabase (Cloud Database)
        DB[(PostgreSQL)]
        Storage[ai-models Bucket]
    end

    subgraph Client Application (Expo Mobile App)
        AppLayout[app/_layout.tsx]
        DataContext[src/hooks/useDashboardData.tsx]
        CalcEngine[src/services/calculations.ts]
        XGBPredict[src/services/xgboostPredictor.ts]
        LocalFallback[model.json / model_metadata.json]
    end

    subgraph Training Pipeline (Local / GitHub Actions)
        PythonTrain[scratch/train_xgboost.py]
    end

    subgraph Web Prototype
        ExpressProxy[web-prototype/server.js]
        WebDashboard[web-prototype/index.html]
    end

    %% Data Fetching & Sync
    DB -->|REST API - fetchAll| DataContext
    DB -->|REST API - fetchAll| ExpressProxy
    Storage -->|HTTP GET model| XGBPredict
    LocalFallback -.->|Local Fallback| XGBPredict
    
    %% Inference
    XGBPredict -->|predictXGBoostDemand| CalcEngine
    CalcEngine -->|Calculates KPIs| DataContext
    
    %% Training
    DB -->|urllib REST| PythonTrain
    PythonTrain -->|HTTP POST upload| Storage
    PythonTrain -->|HTTP POST predictions| DB
```

---

## 📂 Codebase Layout

```
e:/nmsalesforcastapp/
├── app/                       # Expo Router application screens
│   ├── (tabs)/                # Main tab navigator
│   │   ├── index.tsx          # Dashboard screen (KPIs, top items/customers)
│   │   ├── ordervalue.tsx     # Order Value calculator & purchase order cart
│   │   ├── reorder.tsx        # Reorder suggestions based on AI / heuristic forecasts
│   │   ├── reports.tsx        # Historical breakdown, sales trends, inventory health
│   │   └── routes.tsx         # Route expected sales & sector details
│   └── _layout.tsx            # Main app navigation & loading provider
├── assets/                    # App assets (icons, splash screens)
├── memory/                    # Permanent Project Memory System (Brain)
├── scratch/                   # Scripting & Model training workspace
│   ├── generate_test_samples.py # Script generating samples to verify predictor parity
│   ├── test_predictor.js      # Runs predictions in JS environment to verify parity
│   ├── test_samples.json      # Test inputs and expected outputs
│   └── train_xgboost.py       # Main python pipeline for training and metrics logging
├── src/                       # Common source code for React Native
│   ├── hooks/
│   │   └── useDashboardData.tsx # Main data context; handles API sync & sector filters
│   ├── services/
│   │   ├── calculations.ts    # Central computations engine (45 inventory/KPI metrics)
│   │   ├── model.json         # Local fallback copy of trained XGBoost trees
│   │   ├── model_metadata.json# Local fallback copy of trained model metadata
│   │   ├── supabase.ts        # Service role Supabase client definition & pagination helper
│   │   └── xgboostPredictor.ts# In-app client-side tree traversal predictor
│   └── theme/
│       └── index.ts           # Global color scheme, spacing, shadows and styles
└── web-prototype/             # Standalone Node/Express server and web UI
    ├── index.html             # Prototype dashboard layout
    └── server.js              # Server backend doing calculations & proxying DB
```

---

## 🛢️ Database Schema (Supabase PostgreSQL)

The system queries the following database tables. 

### 1. `sales_header`
Stores invoice metadata.
* `id` (uuid, Primary Key)
* `date` (timestamp)
* `subtotal` (numeric)
* `total_discount` (numeric)
* `grand_total` (numeric)
* `sector` (text)
* `route` (text)
* `is_deleted` (boolean)
* `created_at` (timestamp)

### 2. `sales_details`
Stores individual invoice line items.
* `sales_header_id` (uuid, Foreign Key)
* `product_id` (uuid)
* `product_name` (text)
* `quantity` (integer)
* `unit_price` (numeric)
* `unit_cost` (numeric)
* `total_price` (numeric)
* `profit` (numeric)
* `customer_id` (uuid)
* `route_id` (uuid)

### 3. `products`
Stationery products directory.
* `id` (uuid, Primary Key)
* `name` (text)
* `product_code` (text)
* `selling_price` (numeric)
* `cost_price` (numeric)
* `low_stock_qty` (integer)
* `disable` (boolean)

### 4. `stocks`
Current stock balance per sector.
* `product_id` (uuid)
* `product_name` (text)
* `quantity_balance` (integer)
* `unit_cost` (numeric)
* `unit_price` (numeric)
* `batch_number` (text)
* `sector` (text)
* `grn_date` (timestamp)
* `created_at` (timestamp)

### 5. `customers`
Customer details.
* `id` (uuid, Primary Key)
* `name` (text)
* `customer_type` (text)

### 6. `routes`
Geographic routes.
* `id` (uuid, Primary Key)
* `route_name` (text)
* `sector` (text)

### 7. `return_details`
Customer product returns.
* `product_id` (uuid)
* `return_qty` (integer)
* `total_return_value` (numeric)
* `sector` (text)
* `created_at` (timestamp)

### 8. `forecast_accuracy`
AI prediction tracking and MAE/MAPE calculation.
* `id` (uuid, Primary Key)
* `product_id` (uuid)
* `route_id` (uuid)
* `prediction_month` (text - e.g. "2026-06")
* `predicted_qty` (numeric)
* `actual_qty` (numeric, nullable)
* `mae` (numeric, nullable)
* `mape` (numeric, nullable)
* `model_version` (text)
* `trained_at` (timestamp)

---

## 🧮 Inventory & KPI Heuristics (Formulas)

The calculations in [calculations.ts](file:///e:/nmsalesforcastapp/src/services/calculations.ts) utilize the following formulas:

### 1. General Averages
* **Net Quantity Sold ($Q_{\text{net}}$):**
  $$Q_{\text{net}} = \max\left(0, \sum \text{sales\_details.quantity} - \sum \text{return\_details.return\_qty}\right)$$
* **Daily Average ($A_{\text{daily}}$):**
  $$A_{\text{daily}} = \frac{Q_{\text{net}}}{\text{Total Days of History}}$$
* **Overall Average Monthly ($A_{\text{monthly}}$):**
  $$A_{\text{monthly}} = \frac{Q_{\text{net}}}{\text{Total Months of History}}$$

### 2. Inventory Indicators
* **Lead Time Demand ($D_{\text{LT}}$):** (assuming a lead time of 7 days)
  $$D_{\text{LT}} = A_{\text{daily}} \times 7$$
* **Safety Stock ($S_{\text{safety}}$):**
  $$S_{\text{safety}} = \text{round}(D_{\text{LT}} \times 0.2)$$
* **Reorder Point ($RP$):**
  $$RP = \text{round}(D_{\text{LT}} + S_{\text{safety}})$$
* **Stock Coverage (Days):**
  $$\text{Coverage} = \begin{cases} \frac{\text{Current Stock}}{A_{\text{daily}}} & \text{if } A_{\text{daily}} > 0 \\ 999 & \text{if } A_{\text{daily}} = 0 \end{cases}$$
* **Stockout Risk:**
  $$\text{Risk} = \begin{cases} 1 & \text{if } \text{Current Stock} < RP \\ 0 & \text{otherwise} \end{cases}$$

### 3. Forecast Heuristics
* **Rule-Based Monthly Forecast Demand ($F_{\text{rule}}$):**
  $$F_{\text{rule}} = \text{round}(0.4 \cdot L_{30} + 0.25 \cdot R_{\text{avg}} + 0.15 \cdot \text{blended\_visit} + 0.1 \cdot M_{\text{avg}} + 0.1 \cdot A_{\text{monthly}})$$
  *Where $L_{30}$ is last 30 days sales, $R_{\text{avg}}$ is the route average, $M_{\text{avg}}$ is the product-route average monthly sales, and blended_visit is the average of the last 3-5 visits.*
* **Rule-Based Recommended Order Quantity ($O_{\text{rule}}$):**
  $$O_{\text{rule}} = \max\left(0, F_{\text{rule}} + S_{\text{safety}} - \text{Current Stock}\right)$$
* **AI Predicted Recommended Order Quantity ($O_{\text{AI}}$):**
  $$O_{\text{AI}} = \max\left(0, F_{\text{AI}} + S_{\text{safety}} - \text{Current Stock}\right)$$
  *Where $F_{\text{AI}}$ is the sum of XGBoost route-level predictions.*

### 4. Smart Scoring
* **Health Score (Max 100):**
  * Starts at 100.
  * Subtract 30 if current stock is 0.
  * Subtract 15 if Stock Coverage < 7 days (and not 999).
  * Subtract 20 if Stockout Risk is 1.
  * Subtract 25 if no sale in last 90 days (Dead Stock), or 10 if no sale in last 30 days.
  * Clamped: $\max(0, \text{Health Score})$.
* **Priority Score:**
  $$\text{Priority} = \text{round}\left(\min(\text{Growth Rate}, 30) + (N_{\text{routes}} \times 5) + (\text{Frequency} \times 30) + (\text{Stockout Risk} \times 35)\right)$$
* **Smart NM Score:**
  $$\text{Smart Score} = 30 \cdot \min\left(\frac{R_{\text{avg}}}{2 \cdot A_{\text{monthly}}}, 1\right) + 25 \cdot \min\left(\frac{L_{30}}{2 \cdot 30 \cdot A_{\text{daily}}}, 1\right) + 15 \cdot \min\left(\frac{V_3}{2 \cdot R_{\text{avg}}}, 1\right) + 10 \cdot \min\left(\frac{C_{\text{cust}}}{50}, 1\right) + 10 \cdot \min\left(\frac{\text{Growth}}{50}, 1\right) + 10 \cdot \min\left(\frac{\text{Seasonal Index}}{2}, 1\right)$$
  *Where $V_3$ is the last 3 route visits average, and $C_{\text{cust}}$ is customer coverage.*

> Note (2026-12-05): demand, ABC, order and status rules were replaced in Phase 2. See src/services/inventory.ts and DECISIONS.md.
