# Roadmap

This document outlines the planned future features, enhancements, and milestones for the **NM Sales Forecast App**.

---

## 🗺️ Project Milestones

```mermaid
gantt
    title NM Sales Forecast App Roadmap
    dateFormat  YYYY-MM
    section Core Infrastructure
    Automate Monthly Training     :2026-06, 2026-07
    EAS Native Compilation        :2026-07, 2026-08
    section Offline Improvements
    Offline DB Caching (SQLite)   :2026-08, 2026-10
    Local Revisit Notifications  :2026-09, 2026-10
    section ML Model Upgrades
    Promotional Features          :2026-10, 2026-12
    Multi-Tenancy Support         :2027-01, 2027-03
```

---

## 📋 Detail Breakdown

### Phase 1: Automation & Production Prep (Q3 2026)
* **Goal:** Streamline release cycles and ensure model training requires zero manual intervention.
* **Key Tasks:**
  * Configure **GitHub Actions** workflows executing [train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py) on a cron schedule (runs 1st of every month at midnight).
  * Configure environment variables for Supabase keys securely in repository secrets.
  * Run native compilation build verification via **EAS Build** to prepare `.ipa` (iOS) and `.apk` (Android) binaries.

### Phase 2: Offline Caching & Alerts (Q3 - Q4 2026)
* **Goal:** Enable full database operations in zero-connectivity areas (not just offline forecasts).
* **Key Tasks:**
  * Integrate an on-device local cache database (e.g., SQLite via `expo-sqlite` or WatermelonDB) to cache raw Supabase table data.
  * Sync mutations (e.g., orders placed) locally and push to Supabase when connectivity resumes.
  * Configure push notification prompts alerting sales reps to visit retail shops flagged under Customer Revisit Alerts.

### Phase 3: Enhanced ML Features (Q4 2026)
* **Goal:** Maximize forecast accuracy during peak stationery sales seasons (e.g., school terms start).
* **Key Tasks:**
  * Incorporate promotion banners, stationery discount calendars, and Sri Lankan holiday schedules into the input feature vectors.
  * Add price elasticity metrics (tracking demand changes against product price adjustments).
  * Refine XGBoost hyperparameters automatically via grid search during the monthly run.

### Phase 4: Multi-Tenancy (Q1 2027)
* **Goal:** Expand system architectures to support other distribution merchants.
* **Key Tasks:**
  * Refactor schema to isolate table entries by Merchant ID.
  * Integrate user authentication rules (Row Level Security) ensuring merchants only view their respective inventory statistics and custom-trained model parameters.
