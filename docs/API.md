# API notes
Base URL: `/api/v1`. JSON errors use `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/login` | Public | Issue demo access token |
| GET | `/auth/me` | Authenticated | Current session |
| GET | `/employees` | Authenticated | Employee directory, no salary data |
| POST | `/attendance/check-in` | Authenticated | Record check-in |
| POST | `/attendance/check-out` | Authenticated | Record check-out |
| GET | `/leave` | Authenticated | List visible leave requests |
| POST | `/leave` | Authenticated | Create leave request |
| PATCH | `/leave/:id/decision` | Manager/HR/Admin | Approve or reject pending leave |
| POST | `/payroll/runs` | Payroll/HR/Admin | Create idempotent draft payroll run |

Payroll calculation service: `POST http://localhost:8001/v1/calculate`.
