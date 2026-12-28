# Neha Enterprises — Phase 3 Security & Dependency Audit

- **Wizard Access Control**: Super Admin only (`canManageRoles` sensitive flag enforced server-side; `sales` returns `403`).
- **Zero Secrets Exposure**: `GET /api/v1/admin/onboarding/providers` returns only masked `disabled` statuses for all 8 external providers.
- **Carried Dependency Advisories** (no unapproved breaking upgrades executed):
  - Frontend: `2` (`1` moderate, `1` high, `0` critical — `next@15.5.31` / `postcss`).
  - Backend: `5` (`2` moderate, `3` high, `0` critical — `zod@4`, `exceljs`/`unzipper`, `uuid`).
- See [DEPENDENCY_VULNERABILITY_MATRIX.md](file:///g:/Usama/Usama/Neha%20enterpises/docs/DEPENDENCY_VULNERABILITY_MATRIX.md) for full remediation & rollback requirements.
