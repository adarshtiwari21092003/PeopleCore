# PeopleCore — HRMS & Workforce Management

A runnable modular foundation for the PeopleCore assessment. It includes a distinctive editorial-style Next.js interface, Express API, PostgreSQL/Prisma data model, Python/FastAPI payroll calculation service, Docker Compose, basic tests, and CI.

> This package is an implementation foundation, not a claim that every production integration in all 15 assessments is already complete. The README marks implemented foundations and remaining production work honestly.

## Design direction
Warm ivory surfaces, forest-green navigation, muted terracotta accents, serif display typography, generous whitespace, editorial grids, and calendar/report-first module layouts. This is intentionally different from a conventional dark/navy admin dashboard.

## Quick start
Prerequisites: Node.js 20+, Python 3.11+, Docker Desktop.

1. Copy `.env.example` to `.env` and change secrets for any shared environment.
2. Start infrastructure:
   ```bash
   docker compose up -d db redis
   ```
3. API:
   ```bash
   cd apps/api
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run seed
   npm run dev
   ```
4. Web:
   ```bash
   cd apps/web
   npm install
   npm run dev
   ```
5. Payroll service:
   ```bash
   cd services/payroll
   python -m venv .venv
   # Windows: .venv\Scripts\Activate.ps1
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8001
   ```

Web: http://localhost:3000  
API health: http://localhost:4000/health  
Payroll docs: http://localhost:8001/docs

## Demo credentials
Seed script creates:
- `admin@peoplecore.local` / `PeopleCoreDemo!2026`
- `hr@peoplecore.local` / `PeopleCoreDemo!2026`
- `manager@peoplecore.local` / `PeopleCoreDemo!2026`
- `employee@peoplecore.local` / `PeopleCoreDemo!2026`

Change these before any deployment. Synthetic demo records only.

## Implemented foundations
- Responsive Next.js App Router interface with dashboard, employees, attendance, leave, payroll, performance and settings navigation.
- Express API with JWT login, role-aware route middleware, employee listing, leave request/decision endpoints, attendance check-in/out, payroll run endpoint and health endpoint.
- Prisma relational schema for users, employees, departments, attendance, shifts, leave, salary components, payroll periods/runs/items, payslips, reviews, documents and audit events.
- Python payroll calculation using `Decimal`, explicit rounding, validation and tests.
- Docker Compose for PostgreSQL and Redis; container definitions for app services.
- GitHub Actions basic test/build workflow.

## Assessment coverage and honest status
The repository gives working starting implementations for Assessments 01–07, 09, 11–13 and selected foundations for 08, 10, 14 and 15. Full production-grade completion still requires: end-to-end authorization matrix and tenant isolation, robust refresh/revocation, complete overnight/time-zone/holiday leave engine, pgvector ingestion/retrieval, production LLM provider and evaluation harness, LangGraph checkpointed workflow with approvals, real mail/calendar/document provider adapters, signed mock export pipeline, protected-branch configuration, full Playwright/API/security suite, deployment secrets/TLS/backups/restore drill, observability and incident runbooks. These are explicitly not represented as complete.

## API overview
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/employees`
- `POST /api/v1/attendance/check-in`
- `POST /api/v1/attendance/check-out`
- `GET /api/v1/leave`
- `POST /api/v1/leave`
- `PATCH /api/v1/leave/:id/decision`
- `POST /api/v1/payroll/runs`
- `GET /health`

All write operations should be exercised with synthetic data only. Payroll is a calculation/demo workflow and does not initiate payments.

## Security notes
- Never commit `.env`; use a secret manager in deployment.
- Demo passwords are for local synthetic data only.
- Salary fields should only be returned to payroll/HR/admin roles. Extend the included role guard with resource-level checks before production.
- AI endpoints should be feature-flagged and must not perform consequential actions without explicit human approval.
- Do not use real employee, banking, or payroll data in this assessment environment.
