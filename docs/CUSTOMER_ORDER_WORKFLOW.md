# Neha Enterprises — Customer Order Workflow (Phase 1E)

Reuses [lib/orderWorkflow.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/orderWorkflow.js) and adds account ownership + Buy Again revalidation in [services/accountDataService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/accountDataService.js).

- **Account filtering**: `filterOrdersForAccount(orders, { accountId, tab, searchRef, dateFilter })` isolates orders by `ownerAccountId` and supports `all`, `active`, `delivered`, `cancelled`, `returned` tabs plus reference search and 7d/30d filters.
- **Order detail authorisation notice**: `/account/orders/[reference]` checks `ownerAccountId` locally and explicitly notes that server-side ownership verification is required in production (an order reference alone is never authorisation).
- **Buy Again revalidation**: `revalidateBuyAgainItem(orderItem, catalogueProducts)` checks live catalogue availability and variant existence, adopts **current** catalogue pricing (never blindly reusing historical order prices), and routes custom PC builds back through `/build-pc`.
- **Returns & Refunds**: Reuses `evaluateReturnEligibility` + configurable 6-status refund workflow (`requested`, `under-review`, `approved`, `processing`, `completed`, `rejected`) without inventing return windows, fees, or bank transfers.
