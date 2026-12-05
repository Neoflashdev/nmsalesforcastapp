# AI Context & Forecasting System

The NM Sales Forecast App uses a hybrid model of **Machine Learning (XGBoost Regressor)** and **Heuristic Rules** to generate highly accurate demand forecasts and inventory suggestions. 

---

## 🧠 Machine Learning Engine: XGBoost

The system implements a gradient boosted decision tree regressor using the Python `xgboost` package. 

### 1. Model Files & Hosting
* **Storage Location:** Supabase Storage bucket `ai-models`
* **JSON Model Tree:** `model.json` (contains serialized decision tree structures).
* **Metadata & Parameters:** `model_metadata.json` (contains training info, target encodings, global averages, and features).
* **Client Fallback:** If the network request fails or times out (> 6s), the app falls back to local files in the codebase:
  * [src/services/model.json](file:///e:/nmsalesforcastapp/src/services/model.json)
  * [src/services/model_metadata.json](file:///e:/nmsalesforcastapp/src/services/model_metadata.json)

---

## 📊 Feature Engineering

The model takes **16 engineered features** in a strict chronological order. Both the Python training pipeline and the TypeScript runtime predictor must construct the input feature record identically.

| Feature Index | Feature Name | Description |
| :--- | :--- | :--- |
| 1 | `item_id_encoded` | Target-encoded Product ID (average monthly historical sales of the product). |
| 2 | `route_id_encoded` | Target-encoded Route ID (average monthly historical sales of the route). |
| 3 | `month_sin` | Cyclical month encoder: $\sin(2\pi \cdot \text{month} / 12)$ |
| 4 | `month_cos` | Cyclical month encoder: $\cos(2\pi \cdot \text{month} / 12)$ |
| 5 | `last7` | Net sales of this item on this route in the last 7 days. |
| 6 | `last30` | Net sales of this item on this route in the last 30 days. |
| 7 | `last90` | Net sales of this item on this route in the last 90 days. |
| 8 | `route_avg_all` | Average sales per visit for all items on this route. |
| 9 | `route_item_avg` | Average sales per visit for *this* item on *this* route. |
| 10 | `monthly_avg` | Historical monthly average sales for this item on this route. |
| 11 | `overall_avg_monthly`| Historical monthly average sales for this item across *all* routes. |
| 12 | `growth_rate` | Monthly growth rate percentage between the last two months. |
| 13 | `frequency` | Sales frequency: $\frac{\text{Days sold}}{\text{Total days}} \times 100$ |
| 14 | `customer_coverage` | Count of unique customers on this route who buy this product. |
| 15 | `days_since_last_sale`| Elapsed days since the last sale of this item on this route (999 if no sale). |
| 16 | `seasonal_index` | Seasonality metric: $\frac{\text{monthly\_avg}}{\text{overall\_avg\_monthly}}$ |

### Cyclical Month Features
Since demand varies seasonally, the calendar month (1-12) is converted into cyclical 2D coordinates:
$$\text{month\_sin} = \sin\left(\frac{2\pi \cdot \text{month}}{12}\right)$$
$$\text{month\_cos} = \cos\left(\frac{2\pi \cdot \text{month}}{12}\right)$$

### Target Encodings
To avoid high-cardinality categorical variables for products and routes, we target-encode:
* **`item_id_encoded`:** Historical total net sales for the product divided by total months of records.
* **`route_id_encoded`:** Historical total net sales across all products on the route divided by total months of records.
* *Fallback:* If a new product or route is encountered, the predictor falls back to `item_encoding_fallback`, `route_encoding_fallback`, or `route_avg_all_fallback` calculated during model training.

---

## ⚡ Client-Side Inference (TypeScript)

The app performs prediction offline-first directly on the device using a custom JSON tree interpreter.
* **Path:** [xgboostPredictor.ts](file:///e:/nmsalesforcastapp/src/services/xgboostPredictor.ts)
* **Prediction Flow:**
  1. The client loads the JSON tree model.
  2. For each decision tree in `model.json`, the predictor traverses nodes based on feature splits.
  3. If a feature is missing or `NaN`, it defaults to the `missing` child node, or falls back to the `yes` child node.
  4. The leaf values are aggregated:
     $$\text{raw\_score} = \text{base\_score} + \sum_{t \in \text{trees}} \text{leaf\_score}_t$$
  5. The raw score is clipped at 0 to ensure non-negative forecasts:
     $$\text{forecast} = \max(0, \text{raw\_score})$$

---

## 📈 Accuracy Tracking (PostgreSQL)

To monitor prediction performance, the training script [train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py) writes and updates entries in the `forecast_accuracy` table.

### Accuracy Metrics
On the 1st of every month, when a new model is trained:
1. **Actual Sales Update:** The script fetches real sales data for the *previous* prediction month and writes it into `actual_qty`.
2. **Error Calculation:**
   * **Mean Absolute Error (MAE):**
     $$\text{MAE} = |\text{predicted\_qty} - \text{actual\_qty}|$$
   * **Mean Absolute Percentage Error (MAPE):**
     $$\text{MAPE} = \begin{cases} \frac{|\text{predicted\_qty} - \text{actual\_qty}|}{\text{actual\_qty}} \times 100 & \text{if } \text{actual\_qty} > 0 \\ 0 & \text{if } \text{actual\_qty} = 0 \end{cases}$$
3. **Insert New Predictions:** The script generates features for the *upcoming* month, runs predictions using the newly-trained booster, and inserts new records with `actual_qty` set to `null` to await the next month's actual transactions.
