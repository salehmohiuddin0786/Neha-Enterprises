# Neha Enterprises — Phase 2D Permission Matrix

All Phase 2D endpoints enforce server-side authentication and RBAC via [api.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/routes/api.js).

| Method & Endpoint | Auth / Permission Gate |
| --- | --- |
| `GET /api/v1/delivery/check/:pincode` | Public (no PII) |
| `GET /api/v1/cart`, `POST /api/v1/cart/items`, `POST /api/v1/cart/coupon` | `optionalCustomerAuth` |
| `POST /api/v1/cart/merge` | `requireCustomerAuth` |
| `POST /api/v1/checkout`, `POST /api/v1/pc-builds` | `optionalCustomerAuth` |
| `POST /api/v1/webhooks/payments` | HMAC-SHA256 `timingSafeEqual` signature |
| `GET/POST /api/v1/account/addresses` | `requireCustomerAuth` (owner-scoped) |
| `GET /api/v1/account/orders`, `GET /api/v1/account/orders/:reference` | `requireCustomerAuth` (`user_id` ownership enforced) |
| `POST /api/v1/account/returns` | `requireCustomerAuth` |
| `GET /api/v1/admin/customers` | `requireAdminAuth` + `customers:view` |
| `POST /api/v1/admin/customers` | `requireAdminAuth` + `customers:create` |
| `GET /api/v1/admin/orders` | `requireAdminAuth` + `orders:view` |
| `POST /api/v1/admin/orders/:id/status`, `POST /api/v1/admin/delivery/zones` | `requireAdminAuth` + `orders:edit` |
| `POST /api/v1/admin/orders/:id/fulfill` | `requireAdminAuth` + `orders:approve` |
| `POST /api/v1/admin/pos/sessions`, `:id/close`, `/pos/sales` | `requireAdminAuth` + `sales:create` |
| `POST /api/v1/admin/returns` | `requireAdminAuth` + `returns:approve` |
| `POST /api/v1/admin/refunds` | `requireAdminAuth` + `canApproveRefunds` sensitive flag |
| `POST /api/v1/admin/quotations` | `requireAdminAuth` + `b2b:create` |
| `POST /api/v1/admin/quotations/:id/convert` | `requireAdminAuth` + `b2b:approve` |
| `GET /api/v1/admin/reports/sales-summary` | `requireAdminAuth` + `reports:view` |
| `GET /api/v1/admin/documents` | `requireAdminAuth` + `sales:view` |
