# Assessment implementation register

| Assessment | Included in this ZIP | Additional work before claiming complete |
|---|---|---|
| 01 Frontend | Dashboard shell, responsive UI, module navigation | Complete CRUD screens, form states, accessibility and Playwright journeys |
| 02 APIs | Auth, employee read, attendance, leave, draft payroll run | Remaining lifecycle/shift/review/document/export endpoints and comprehensive tests |
| 03 Data model | Prisma schema and initial migration | Tenant model, leave balances, embedding/chunk metadata, constraints review |
| 04 Security | JWT, basic role guard, salary fields omitted from employee list | Refresh/revocation, resource-level manager scope, document signed URLs, security test matrix |
| 05 Payroll | Decimal calculator and tests | Tax/config rule versioning, proration policy, benchmark and payroll API integration |
| 06 Analytics | Dashboard synthetic KPIs | Dedicated FastAPI analytics service, transparent formulas and tests |
| 07 Attendance/leave | Check-in/out, leave overlap check and approval endpoint | Overnight/time-zone/holiday logic, balance ledger, transaction race protection |
| 08 Integrations | Safe adapter boundaries documented | Provider adapters, webhook verification, mock export and retry queue |
| 09 Docker | Compose services and app Dockerfiles | Worker, network isolation, non-root hardening and resource limits |
| 10 Governance | CI workflow | Branch protections, CODEOWNERS, PR templates and prompt review process |
| 11 CI/CD | Basic build/test workflow | Security scanning, migration validation, eval gates and approval deployment |
| 12 Testing | Payroll tests; API build | Jest/Supertest, Playwright, concurrency/security/failure coverage |
| 13 API docs | Endpoint list in README | OpenAPI spec, Postman collection and schemas |
| 14 Deployment | Render/Neon-compatible app layout | HTTPS/domain, private DB, backups, restore evidence, monitoring and retention |
| 15 Incident | Request IDs, structured errors, payroll idempotency key | Fault injection, runbooks, incident evidence and regression exercise |

Do not mark an assessment complete until its listed evidence exists and its acceptance criteria have been demonstrated.
