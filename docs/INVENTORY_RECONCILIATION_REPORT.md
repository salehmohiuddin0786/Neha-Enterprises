# Neha Enterprises — Inventory Reconciliation Report (Phase 2F)

Verified via [phase2c.test.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/tests/phase2c.test.js) (`5/5` tests PASS, `16.874s` without contention):

- **FIFO Valuation**: `12,400 / 9,600` exact match (+ landed cost allocation).
- **Weighted-Average Valuation**: `13,200 / 8,800` exact match.
- **IMEI Luhn + AES-256-GCM Round-Trip**: PASS (masked output by default; RBAC reveal enforced).
- **Mandatory Perpetual Reconciliation Scenario**: `Src: 23`, `Dst: 4`, `Physical: 27`, `Reserved: 3`, `Damaged: 2`, `Available: 22`, `InTransit: 0` — PASS.
- **Concurrent Reservation Race Protection**: `[201, 409]` — prevents overselling.
- **Stock Count Variance**: Expected `4`, Counted `5`, Variance `+1` — PASS.
