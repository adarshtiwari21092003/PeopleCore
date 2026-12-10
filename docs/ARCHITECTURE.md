# Architecture

```mermaid
flowchart LR
  Browser[Next.js UI] -->|HTTPS / JSON| API[Express REST API]
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis / BullMQ)]
  API --> Payroll[FastAPI Payroll]
  API --> Analytics[FastAPI Analytics - planned]
  API --> Agent[AI Agent Service - planned]
  Payroll --> API
```

## Ownership
- Express API owns authoritative HR business records and authorization.
- PostgreSQL is the system of record.
- Python payroll service owns deterministic payroll arithmetic only; it does not own employee master data.
- Future analytics/AI services consume authorized, minimized projections and do not become sources of truth.

## Important invariants
- Unique employee code and email.
- One attendance row per employee/work date.
- One payroll run per idempotency key.
- One payroll item per employee per run.
- Decimal currency arithmetic with explicit rounding.
- Leave overlap checked before creation; production implementation should add serializable transaction or exclusion strategy to close concurrent race windows.
