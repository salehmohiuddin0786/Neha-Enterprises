# Neha Enterprises — Inventory Valuation Policy & Landed Cost Allocation (Phase 2C)

Implemented in `backend/src/services/inventoryValuationService.js` (integer paise).

> **Policy Notice**: Selecting FIFO vs Weighted-Average for official commercial financial reporting requires explicit **owner & CA approval** before Phase 2E/launch.

## Verified Mandatory Scenario (`backend/tests/phase2c.test.js`)
Layers: `10` units @ `₹1,000` + `10` units @ `₹1,200` (Total = `₹22,000`). Issue `12` units:
- **FIFO**: Issued Cost = **`₹12,400`** (`1240000p`), Remaining Value = **`₹9,600`** (`960000p`).
- **Weighted-Average**: Avg Unit Cost = **`₹1,100`** (`110000p`), Issued Cost = **`₹13,200`** (`1320000p`), Remaining Value = **`₹8,800`** (`880000p`).
- **Landed Cost Allocation** (`allocateLandedCost`): Supports `value`, `quantity`, and `weight` methods. Remainder absorbed deterministically on final line so `sum(allocatedPaise) === totalChargePaise` exactly (`10000p` across 3 lines → `3333 + 3333 + 3334 = 10000p`).
