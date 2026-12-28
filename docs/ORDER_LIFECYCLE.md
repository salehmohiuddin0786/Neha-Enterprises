# Neha Enterprises — Order Lifecycle (Phase 2D)

Source of truth: `ORDER_TRANSITIONS` and `canTransitionOrder` in [orderEngineService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/orderEngineService.js).

## 12-State Finite State Machine

| Current State | Allowed Next States |
| --- | --- |
| `pending` | `awaiting_payment`, `confirmed`, `cancelled` |
| `awaiting_payment` | `confirmed`, `cancelled` |
| `confirmed` | `processing`, `packed`, `ready_for_pickup`, `cancelled` |
| `processing` | `packed`, `ready_for_pickup`, `cancelled` |
| `packed` | `ready_for_pickup`, `shipped`, `out_for_delivery`, `delivered`, `cancelled` |
| `ready_for_pickup` | `delivered`, `cancelled` |
| `shipped` | `out_for_delivery`, `delivered`, `partially_returned`, `returned` |
| `out_for_delivery` | `delivered`, `shipped`, `partially_returned`, `returned` |
| `delivered` | `partially_returned`, `returned` |
| `partially_returned` | `returned` |
| `returned` | _(terminal)_ |
| `cancelled` | _(terminal)_ |

## Integrity Rules
- Every status change writes an append-only row in `order_status_history`.
- Transitioning to `cancelled` releases active inventory reservations atomically through Phase 2C inventory ledger services.
- `GET /api/v1/account/orders` and `GET /api/v1/account/orders/:reference` strictly enforce `user_id` ownership (cross-customer lookup returns `404`, verified in `phase2d.test.js`).
- Sales summary reporting (`GET /api/v1/admin/reports/sales-summary`) excludes `cancelled` orders.
