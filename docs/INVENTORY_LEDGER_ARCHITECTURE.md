# Neha Enterprises — Inventory Ledger Architecture

Implemented in [lib/inventoryLedger.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/inventoryLedger.js).

- **Single Source of Truth**: Stock totals (`opening`, `purchased`, `sold`, `reserved`, `returned`, `damaged`, `inTransit`, `adjusted`, `onHand`, `available`) are **always derived** from immutable movement entries — zero contradictory stock counters exist.
- **Guards**: Prevents negative available stock (unless explicit future `allowBackorder` flag is set), blocks duplicate movement postings sharing `sourceRef + sku + type`, and posts balanced `transfer_out` / `transfer_in` pairs across locations (`createBalancedTransfer`).
- **Audit Logging**: Every adjustment and transfer appends a timestamped entry to `auditLogs`.
