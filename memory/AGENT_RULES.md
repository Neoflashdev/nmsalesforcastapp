# Agent Behavior Rules

This document outlines the rules and guidelines that AI agents must follow when working on the **NM Sales Forecast App** project. These rules ensure consistency, preserve architecture, and maintain the Project Memory System as the source of truth.

---

## Agent Behavior Workflow

### 1. Before Performing Any Task

Before analyzing the codebase or making any modifications, you must read the following files in this order:

1. [START_HERE.md](file:///e:/nmsalesforcastapp/memory/START_HERE.md) - Reading order and links.
2. [AI_CONTEXT.md](file:///e:/nmsalesforcastapp/memory/AI_CONTEXT.md) - AI integration, model specifications, and credentials.
3. [ARCHITECTURE.md](file:///e:/nmsalesforcastapp/memory/ARCHITECTURE.md) - System architecture and directory layout.
4. [CURRENT_STATE.md](file:///e:/nmsalesforcastapp/memory/CURRENT_STATE.md) - Current status, tasks, and issues.
5. [DECISIONS.md](file:///e:/nmsalesforcastapp/memory/DECISIONS.md) - Completed technical and design decisions.

> [!IMPORTANT]
> When starting a new chat session, you **must** begin by reading these files.

### 2. After Successfully Completing a Task

Once a task is successfully completed, you must update the Project Memory System before considering the work done:

1. Update [CURRENT_STATE.md](file:///e:/nmsalesforcastapp/memory/CURRENT_STATE.md) (e.g., move tasks to Completed, update Known Issues).
2. Add a new chronological entry to the bottom of [TASK_HISTORY.md](file:///e:/nmsalesforcastapp/memory/TASK_HISTORY.md) using the specified format.
3. Update [DECISIONS.md](file:///e:/nmsalesforcastapp/memory/DECISIONS.md) if a new technical, design, or business decision was made.
4. Update [ARCHITECTURE.md](file:///e:/nmsalesforcastapp/memory/ARCHITECTURE.md) if the folder structure or system architecture changed.
5. Update [ROADMAP.md](file:///e:/nmsalesforcastapp/memory/ROADMAP.md) if project progress changed.

---

## Code Quality Rules

To maintain a clean and reliable codebase:

* **Preserve Existing Architecture**: Respect the structure of the Expo App, Supabase connection logic, calculations engine, and Python training scripts.
* **Avoid Unnecessary Complexity**: Keep algorithms and code readable, performant, and focused.
* **Prefer Maintainable Code**: Write clean typescript/javascript and python code, add comments where necessary, and ensure type safety.
* **Document Decisions**: Any significant technical design decisions must be recorded in [DECISIONS.md](file:///e:/nmsalesforcastapp/memory/DECISIONS.md).
* **Keep Memory Updated**: Do not allow memory files to go out of sync with the codebase.
* **Do Not Delete History**: Never delete historical entries in [TASK_HISTORY.md](file:///e:/nmsalesforcastapp/memory/TASK_HISTORY.md) or rewrite completed entries in [DECISIONS.md](file:///e:/nmsalesforcastapp/memory/DECISIONS.md) unless explicitly instructed by the user.

---

## Memory Maintenance Formats

> [!WARNING]
> You must strictly adhere to the following markdown formats when adding or updating entries.

### Task History Entry Format
```markdown
Date: YYYY-MM-DD
Task: [Short Task Title]
Summary: [Detailed summary of what was completed]
Files Created:
- [filename](file:///absolute/path/to/file)
Files Modified:
- [filename](file:///absolute/path/to/file)
Important Notes: [Key takeaways, test status, or warnings]
```

### Decision Entry Format
```markdown
Date: YYYY-MM-DD
Decision: [What was decided]
Reason: [Why this decision was made]
Impact: [The technical or operational impact of this decision]
```

### Current State Format
```markdown
Completed:
- [Item 1]
- [Item 2]

In Progress:
- [Item 1]

Next Tasks:
- [Item 1]

Known Issues:
- [Issue 1]
```
