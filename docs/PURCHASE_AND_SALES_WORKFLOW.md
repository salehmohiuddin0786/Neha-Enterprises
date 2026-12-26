# Neha Enterprises — Purchase & Sales Workflow

- **Purchases**: `/admin/purchases`, `/purchase-orders`, `/goods-receipts`, `/purchase-returns` maintain separate PO and Goods Receipt statuses; only approved GRNs may post to the perpetual stock ledger (duplicate posting blocked by `sourceRef`).
- **Sales & Retail POS**: `/admin/sales` and `/admin/pos` provide walk-in/retail billing previews watermarked `DEMO`, sharing the same product catalog and order architecture without creating a second stock ledger.
- **Order Fulfilment**: `/admin/orders/*` reads directly from `StoreProvider.demoOrders` and reuses Phase 1D transition rules — never auto-advancing orders to paid, shipped, or delivered.
