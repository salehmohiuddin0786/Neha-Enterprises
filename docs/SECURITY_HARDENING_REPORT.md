# Neha Enterprises — Security Hardening Report (Phase 5)

- **Verified Controls (`phase5.test.js` + prior suites)**:
  - Unauthenticated admin route blocked (`401`).
  - RBAC: `sales` blocked (`403`) from `/admin/finance/trial-balance`, `/admin/system/health`, `/admin/onboarding/wizard`.
  - Missing CSRF token on mutating admin POST rejected (`403`); readable double-submit CSRF cookie scoped to `path: "/"` while HttpOnly session cookie stays scoped to `path: "/api/v1"`.
  - Cross-customer order isolation (`404`, `phase2d.test.js`).
  - SQLi (`' OR 1=1 --`) & XSS (`<script>alert(1)</script>`) payloads safely parameterized/escaped on public endpoints.
  - Security headers & private `Cache-Control: no-store` active in [next.config.mjs](file:///g:/Usama/Usama/Neha%20enterpises/next.config.mjs).
  - Fail-closed `validateProductionEnv.js` rejects `_dev`/`_test`/`recovery` DBs, `root`, weak secrets, `*` CORS, `COOKIE_SECURE !== true`, and Swagger.
  - Windows launchers audited: `BAT_COUNT=6`, `UNSAFE_MATCHES=0`.
- **Carried Dependency Advisories (`BLOCKED` awaiting breaking-upgrade approval)**:
  - Frontend: `2` (`1` moderate, `1` high, `0` critical — `next@15.5.31` / `postcss`).
  - Backend: `5` (`2` moderate, `3` high, `0` critical — `zod@4`, `exceljs`/`unzipper`, `uuid`).
- **Classification**: Application controls **`PASS`** · Breaking dependency upgrades **`BLOCKED`**.
