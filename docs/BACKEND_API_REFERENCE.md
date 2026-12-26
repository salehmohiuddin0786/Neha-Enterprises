# Neha Enterprises — Backend API Reference (Phase 2A)

Interactive OpenAPI 3.0.3 documentation available in development at `http://127.0.0.1:5050/api/docs` (JSON spec: `/api/v1/openapi.json`). Automatically disabled in production (`NODE_ENV=production`).

| Method | Path | Auth | Permission / Flag | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | — | Liveness & external provider disabled status |
| `GET` | `/api/v1/ready` | Public | — | MySQL readiness (`503` if DB down) |
| `GET` | `/api/v1/settings/public` | Public | — | Non-sensitive public settings only |
| `POST` | `/api/v1/auth/register` | Public | Rate-limited | Customer registration (`201`, sets HttpOnly cookie) |
| `POST` | `/api/v1/auth/login` | Public | Rate-limited | Customer login |
| `POST` | `/api/v1/auth/forgot-password` | Public | Rate-limited | Generic recovery request log (email/SMS disabled) |
| `POST` | `/api/v1/auth/reset-password` | Public | Rate-limited | Single-use hashed reset token completion |
| `POST` | `/api/v1/auth/logout` | Customer | CSRF | Revoke session & clear cookie |
| `GET` | `/api/v1/auth/me` | Customer | — | Current authenticated customer |
| `POST` | `/api/v1/auth/change-password` | Customer | CSRF | Change password & revoke other sessions |
| `GET` | `/api/v1/auth/sessions` | Customer | — | List own customer sessions |
| `DELETE` | `/api/v1/auth/sessions/:id` | Customer | CSRF | Revoke specific own session |
| `GET/PATCH` | `/api/v1/account/profile` | Customer | CSRF on PATCH | Read/update own profile |
| `POST` | `/api/v1/admin/auth/login` | Public | Rate-limited | Admin ERP login (`staff`/`both` only) |
| `POST` | `/api/v1/admin/auth/logout` | Admin | CSRF | Revoke admin session |
| `GET` | `/api/v1/admin/auth/me` | Admin | — | Current admin + roles + permissions |
| `POST` | `/api/v1/admin/auth/change-password` | Admin | CSRF | Change password & revoke other sessions |
| `GET/DELETE` | `/api/v1/admin/auth/sessions[/:id]` | Admin | CSRF on DELETE | Manage own admin sessions |
| `GET/PATCH` | `/api/v1/admin/profile` | Admin | CSRF on PATCH | Own staff profile |
| `GET` | `/api/v1/admin/staff` | Admin | `staff:view` | Staff directory (PII masked w/o flag) |
| `GET` | `/api/v1/admin/roles` | Admin | `roles:view` | List 9 roles & mapped permissions |
| `GET` | `/api/v1/admin/permissions` | Admin | `roles:view` | List 152 granular permissions |
| `POST` | `/api/v1/admin/roles/assign` | Admin | `canManageRoles` + CSRF | Assign role (no escalation) |
| `POST` | `/api/v1/admin/roles/revoke` | Admin | `canManageRoles` + CSRF | Revoke role (final owner protected) |
| `GET` | `/api/v1/admin/settings` | Admin | `settings:view` | List settings (sensitive masked w/o flag) |
| `PATCH` | `/api/v1/admin/settings/:key` | Admin | `settings:edit` + CSRF | Update setting (`canManageSensitiveSettings` for sensitive) |
| `GET` | `/api/v1/admin/audit-logs` | Admin | `audit:view` | Paginated append-only audit logs |
| `GET` | `/api/v1/admin/access/pricing` | Admin | `pricing:view` | Field-level cost/margin access check |
| `GET` | `/api/v1/admin/access/finance` | Admin | `canViewFinancialReports` | Financial reports access check |
