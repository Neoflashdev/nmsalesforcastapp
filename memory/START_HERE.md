# Project Memory System

Welcome! This directory is the permanent project brain and source of truth for the **NM Sales Forecast App**. 

If you are an AI assistant starting a new chat session, please read the memory files in the specified order to understand the context, architecture, rules, and current status of the project.

---

## 📖 Reading Order & Links

For the best onboarding experience, read these files in the following order:

0. 📂 **[NEXT_SESSION.md](file:///e:/nmsalesforcastapp/memory/NEXT_SESSION.md)**
   * *Purpose:* Latest handoff: where work stopped, what is waiting on the user. Read before the rest.

1. 📂 **[AGENT_RULES.md](file:///e:/nmsalesforcastapp/memory/AGENT_RULES.md)**
   * *Purpose:* Critical instructions on agent behavior, code quality, and how to maintain this memory system. Read this first!
2. 📂 **[PROJECT_OVERVIEW.md](file:///e:/nmsalesforcastapp/memory/PROJECT_OVERVIEW.md)**
   * *Purpose:* High-level overview of the application, business context, tech stack, and goals.
3. 📂 **[AI_CONTEXT.md](file:///e:/nmsalesforcastapp/memory/AI_CONTEXT.md)**
   * *Purpose:* Details on the machine learning models (XGBoost), target encodings, feature engineering, and Supabase integration.
4. 📂 **[ARCHITECTURE.md](file:///e:/nmsalesforcastapp/memory/ARCHITECTURE.md)**
   * *Purpose:* Codebase layout, data flow diagram, database schema details, and calculation formulas.
5. 📂 **[CURRENT_STATE.md](file:///e:/nmsalesforcastapp/memory/CURRENT_STATE.md)**
   * *Purpose:* What features are currently implemented, active tasks in progress, next items, and known issues.
6. 📂 **[DECISIONS.md](file:///e:/nmsalesforcastapp/memory/DECISIONS.md)**
   * *Purpose:* Record of key technical, architectural, and business choices made over the project lifetime.
7. 📂 **[ROADMAP.md](file:///e:/nmsalesforcastapp/memory/ROADMAP.md)**
   * *Purpose:* Long-term features, project milestones, and vision.
8. 📂 **[TASK_HISTORY.md](file:///e:/nmsalesforcastapp/memory/TASK_HISTORY.md)**
   * *Purpose:* Archive of all completed tasks.

---

## 🛠️ Main Codebase Entry Points

* 📱 **Expo App Router Entry:** [package.json](file:///e:/nmsalesforcastapp/package.json) / [app/_layout.tsx](file:///e:/nmsalesforcastapp/app/_layout.tsx)
* 🧠 **XGBoost TypeScript Predictor:** [xgboostPredictor.ts](file:///e:/nmsalesforcastapp/src/services/xgboostPredictor.ts)
* 📊 **Calculations Engine:** [calculations.ts](file:///e:/nmsalesforcastapp/src/services/calculations.ts)
* 🐍 **Python XGBoost Training Script:** [train_xgboost.py](file:///e:/nmsalesforcastapp/scratch/train_xgboost.py)
* 🛢️ **Supabase Client Wrapper:** [supabase.ts](file:///e:/nmsalesforcastapp/src/services/supabase.ts)
* 🕸️ **Web Prototype Backend Proxy:** [server.js](file:///e:/nmsalesforcastapp/web-prototype/server.js)
