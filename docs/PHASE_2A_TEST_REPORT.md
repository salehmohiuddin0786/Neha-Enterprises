# Neha Enterprises — Phase 2A Test Report

## 1. Backend Integration Suite (`Jest` + `Supertest` on `neha_enterprises_test`)
Command: `cd backend; $env:NODE_ENV="test"; npm test`  
Result: **`9 / 9 PASS` (`10.21s`, `0` failed)**

- Health & DB readiness confirm `neha_enterprises_test` isolation & external providers disabled.
- Public settings exclude sensitive keys (`business.gstin` omitted).
- Idempotent seed verified: `9` roles, `152` permissions, `14` settings.
- Customer registration blocks mass assignment (`userType: "staff"` → `400`), hashes password with bcrypt (`$2...`), omits `passwordHash`, defaults `promoConsent: false`, sets `HttpOnly` cookie, blocks duplicates (`409`).
- SQL injection (`' OR '1'='1`) fails with uniform `401 Invalid credentials.`.
- Customer session `/auth/me`, cross-context block on `/admin/roles` (`401`), CSRF enforcement (`403`), profile update, password change revoking other active session, and logout revocation.
- Admin RBAC across `super-admin`, `admin`, `sales`, `accountant`: customer blocked from admin login (`403`), `sales` denied finance (`403`) & sees `canViewCostAndMargins: false`, `accountant` allowed finance & costs, `admin` blocked from escalating to `super-admin` (`403`) & sees masked `business.gstin`, final active `super-admin` protected (`409`), audit logs contain zero secrets and expose no `DELETE`.
- Expired session rejected (`401`).
- Auth rate limiter enforces `429 RATE_LIMITED`.

## 2. Live Browser & Server Checks (Playwright + System Chrome)
- `GET /api/v1/health` → `200`, `GET /api/v1/ready` → `200` (`neha_enterprises_dev`).
- OpenAPI spec: **`27` documented paths**, Swagger UI loaded at `/api/docs/`.
- CORS enforcement: `http://localhost:3001` → `200` (allowed), `https://evil.example.com` → `403` (blocked).
- Demo customer login → `/account` persisted across refresh.
- Separate admin session (`sales`) → `/admin/finance` renders `Restricted View`.

## 3. Honest Untested Scope
- Live backend credential login through the Next.js UI with `NEXT_PUBLIC_AUTH_MODE=backend` set in `.env.local` was verified at API level via Jest/Supertest, not as a separate rebuilt browser run.
- Firefox, WebKit, physical printers, and screen readers remain untracked/untested in Phase 2F backlog.
