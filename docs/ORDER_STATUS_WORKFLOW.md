# Neha Enterprises — Order Status Workflow

Implemented in [lib/orderWorkflow.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/orderWorkflow.js).

## Demo Reference Format

Every local demo order receives a unique reference prefixed with `DEMO-NEHA-` (e.g., `DEMO-NEHA-LFZIQ-UR6H`) and an idempotency key preventing duplicate orders from repeated clicks.

## 12 Configurable Statuses & Allowed Transitions

| Status | Allowed Next Transitions |
|---|---|
| `placed` | `confirmed`, `cancelled` |
| `confirmed` | `processing`, `cancelled` |
| `processing` | `packed`, `cancelled` |
| `packed` | `shipped`, `cancelled` |
| `shipped` | `out-for-delivery` |
| `out-for-delivery` | `delivered` |
| `delivered` | `return-requested` |
| `cancelled` | `refund-initiated` |
| `return-requested` | `returned`, `delivered` |
| `returned` | `refund-initiated` |
| `refund-initiated` | `refunded` |
| `refunded` | *(terminal)* |

## Safety Rules

- Orders **never** auto-advance to fictional shipping/delivery states.
- `/track-order` provides a clearly labelled **Test Scenario Preview** selector solely for UI inspection without mutating the stored order status.
- Cancellation and return eligibility helpers never invent return windows, cancellation fees, or refund timelines.
