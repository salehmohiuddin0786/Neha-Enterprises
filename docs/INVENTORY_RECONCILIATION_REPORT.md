# Neha Enterprises — Inventory Reconciliation Report (Phase 1G)

**Engine**: `lib/inventoryLedger.js` (`deriveStockBySku`, `postStockMovement`, `createBalancedTransfer`)  
**Fixtures**: `SYNTHETIC_STOCK_MOVEMENTS` in `data/adminFixtures.js`  
**Core Invariant**: Stock totals are **always derived** from immutable movement entries — zero duplicated mutable stock counters exist anywhere in the codebase.

---

## 1. Movement Types Covered
`opening`, `purchase_receipt`, `sale`, `reserve`, `release_reserve`, `return_restock`, `damage`, `adjustment_in`, `adjustment_out`, `transfer_out`, `transfer_in`.

Derived balance formula per `(sku, locationId)`:
- `onHand = opening + purchase_receipt + return_restock + adjustment_in + transfer_in - sale - damage - adjustment_out - transfer_out`
- `available = onHand - reserved`
- `inTransit = transfer_out - transfer_in` (per movement trail)

## 2. Phase 1G Reconciliation Test (`tests/phase1g.test.mjs`)
Executed full lifecycle test against `lib/inventoryLedger.js`:
1. `opening` (+10) → onHand 10, available 10
2. `purchase_receipt` (+5, duplicate receipt ID guard verified) → onHand 15, available 15
3. `reserve` (4) → onHand 15, reserved 4, available 11
4. `release_reserve` (1) → onHand 15, reserved 3, available 12
5. `sale` (2) → onHand 13, reserved 3, available 10
6. `return_restock` (1) → onHand 14, reserved 3, available 11
7. `damage` (1) → onHand 13, reserved 3, available 10
8. Balanced `createBalancedTransfer` (3 units: Location A → Location B) → total across both locations preserved (`onHand` unchanged in aggregate, Location A reduced by 3, Location B increased by 3).
9. Negative-stock guard verified (rejects sale/adjustment exceeding `available`).

## 3. Classification & Backend Readiness
- **Status**: **PASS** (`36/36` unit suite green).
- **Single Ledger Guarantee**: Online orders, retail POS, and warehouse transfers share `lib/inventoryLedger.js` — no separate POS stock store exists.
- **Phase 2 Requirement**: Back with MySQL `stock_movements` (append-only) + `FOR UPDATE` concurrency locks and `idempotency_key` UNIQUE constraints.
