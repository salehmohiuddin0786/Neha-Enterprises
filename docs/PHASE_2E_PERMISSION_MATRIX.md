# Neha Enterprises — Phase 2E Permission Matrix

Reuses the existing **9 roles & 152 permissions** without creating duplicate roles. All checks enforced server-side in [api.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/routes/api.js):

| Endpoint Group | Server Permission / Flag |
| --- | --- |
| `GET /admin/finance/{accounts,periods,journals,outbox,cash-bank,expenses,party-ledger}` | `finance:view` |
| `POST /admin/finance/{accounts,journals,cash-bank,cash-bank/transfer,expense-categories,expenses,party-ledger/allocate,hsn-codes}` | `finance:create` |
| `POST /admin/finance/{accounts/init,financial-years,journals/:id/reverse,outbox/run,outbox/:id/retry,expenses/:id/reverse,bank-recon,bank-recon/lines/:id/match}` / `PATCH /periods/:id/status` | `finance:approve` |
| `GET /admin/finance/{trial-balance,profit-loss,balance-sheet,cash-flow,gst-summary,reconciliation}` | `canViewFinancialReports` sensitive flag |
| `GET /admin/dashboard/summary`, `GET /admin/notifications` | `dashboard:view` |
| `POST /admin/warranties` | `orders:edit` |
| `GET/POST/PATCH /admin/warranty-claims` | `returns:view` / `returns:create` / `returns:approve` |
| `POST /admin/workers/reservation-expiry/run` | `inventory:approve` |
| `POST /admin/workers/notifications/run` | `settings:edit` |
| `GET /admin/workers/runs` | `audit:view` |
| `GET /admin/{goods-receipts,purchase-returns}` | `purchases:view` |
| `GET /admin/{returns,refunds}` | `returns:view` |
| `GET /admin/delivery-zones` | `orders:view` |
| `GET /admin/quotations` | `b2b:view` |
| `GET /admin/pc-builds` | `pcBuilder:view` |
| `GET /admin/service-tickets` | `support:view` |
