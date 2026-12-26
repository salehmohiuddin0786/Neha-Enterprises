# Neha Enterprises — Backend RBAC Matrix (Phase 2A)

Enforced authoritatively inside MySQL (`roles`, `permissions`, `role_permissions`, `user_roles`) and Express middleware (`backend/src/middleware/auth.js` + `backend/src/services/rbacService.js`).

## 1. Seeded Counts
- **9 Roles**: `super-admin`, `admin`, `sales`, `inventory`, `orders`, `accountant`, `marketing`, `tech`, `support`.
- **152 Granular Permissions**: `19 modules × 8 actions` (`view`, `create`, `edit`, `approve`, `archive`, `export`, `print`, `manageSettings`).
- **358 Active `role_permissions` Mappings** (deny-by-default for any unmapped pair).

## 2. Sensitive Field / Access Flags (`SENSITIVE_FLAGS`)
| Flag | Allowed Roles | Server Enforcement |
| --- | --- | --- |
| `canViewCostAndMargins` | `super-admin`, `admin`, `accountant` | Field-level pricing check (`/admin/access/pricing`) |
| `canViewFinancialReports` | `super-admin`, `admin`, `accountant` | Route guard (`/admin/access/finance`) |
| `canApproveRefunds` | `super-admin`, `admin`, `accountant` | Reserved for Phase 2E refund endpoints |
| `canViewFullCustomerPII` | `super-admin`, `admin`, `orders` | Masks email/mobile in `/admin/staff` & future customer APIs |
| `canManageRoles` | `super-admin` | Required for `/admin/roles/assign` & `/admin/roles/revoke` |
| `canManageSensitiveSettings` | `super-admin` | Masks & protects `business.gstin`, `numbering.prefixes`, `features.flags` |

## 3. Anti-Escalation Guards
- Non-`super-admin` cannot assign `super-admin` (`403 Forbidden`).
- Final active `super-admin` cannot be revoked (`409 Conflict`).
- Customer sessions (`neha_cust_sid`) are always rejected from `/api/v1/admin/*` (`401`/`403`).
