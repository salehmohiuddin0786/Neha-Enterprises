# Neha Enterprises — MySQL Entity Relationship Model (Phase 2A Foundation)

## 1. Phase 2A Implemented Tables (12 Foundation Entities)

```mermaid
erDiagram
    users ||--o| customer_profiles : has
    users ||--o| staff_profiles : has
    users ||--o{ user_roles : assigned
    roles ||--o{ user_roles : grants
    roles ||--o{ role_permissions : maps
    permissions ||--o{ role_permissions : included_in
    users ||--o{ auth_sessions : opens
    users ||--o{ password_reset_tokens : requests
    users ||--o{ verification_challenges : verifies
    users ||--o{ business_settings : updates
    users ||--o{ audit_logs : performs
```

## 2. Foundation Table Summary
| Table | Key Columns & Constraints | Security / Notes |
| --- | --- | --- |
| `users` | `id` CHAR(36) PK, `email` UNIQUE NULL, `mobile` UNIQUE NULL, `password_hash`, `user_type` ENUM, `status` ENUM | Unified identity; default Sequelize scope hides `password_hash`. |
| `customer_profiles` | `user_id` UNIQUE FK→`users`, `preferred_language`, `promo_consent` BOOL DEFAULT `0` | Opt-out by default. |
| `staff_profiles` | `user_id` UNIQUE FK→`users`, `employee_code` UNIQUE NULL, `department`, `designation` | Staff operational metadata. |
| `roles` | `slug` UNIQUE, `name`, `is_system`, `status` | 9 approved roles seeded. |
| `permissions` | UNIQUE(`module_key`, `action_key`), `is_sensitive` | 152 granular permissions (19 modules × 8 actions). |
| `role_permissions` | UNIQUE(`role_id`, `permission_id`), `status` | 358 active grants. |
| `user_roles` | UNIQUE(`user_id`, `role_id`), `assigned_by` FK, `status` | Supports multi-role assignments + final owner guard. |
| `auth_sessions` | `token_hash` UNIQUE, `csrf_token_hash`, `context` ENUM(`customer`,`admin`), `expires_at`, `revoked_at` | Stores SHA-256 hashes only; strict customer/admin separation. |
| `password_reset_tokens` | `token_hash` UNIQUE, `expires_at`, `consumed_at`, `status` | Single-use hashed reset tokens. |
| `verification_challenges` | `channel` ENUM, `target`, `purpose`, `code_hash`, `attempts`, `max_attempts` | OTP/email verification scaffold (providers disabled). |
| `business_settings` | `setting_key` UNIQUE, `value_json`, `is_sensitive`, `is_public` | Unset/placeholder values; sensitive settings restricted. |
| `audit_logs` | `actor_user_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `request_id`, `before_json`, `after_json` | Append-only via app layer; secrets auto-redacted. |

## 3. Future Domain Entities (Deferred to Phases 2B–2F)
Planned in `PROPOSED_MYSQL_SCHEMA.md` (not created speculatively in Phase 2A): catalogue/products/variants/media/specs, pricing, warehouses/inventory/stock_movements/serials, suppliers/POs/GRNs, sales/POS/orders/payments/returns/refunds, delivery/installations/warranty, PC Builder/quotations, CMS/ads/coupons, support/notifications, double-entry finance/accounting/expenses/GST.
