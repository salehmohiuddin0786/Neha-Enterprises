# Neha Enterprises — Role-Based User Acceptance Test Plan (Phase 3F)

Status: **Prepared for Owner / Staff Sign-Off** (not yet signed off by business owner).

| Role | Key Screens | Core Acceptance Check | Status |
| --- | --- | --- | --- |
| Business Owner / Super Admin | `/admin/setup`, `/admin/readiness`, `/admin/roles` | Save config, approve policies, confirm launch gates | Pending Owner UAT |
| Store Manager | `/admin`, `/admin/orders`, `/admin/inventory` | Monitor live KPIs, orders, low-stock | Pending Owner UAT |
| Sales Executive | `/admin/pos`, `/admin/customers`, `/admin/pc-builder/*` | Create quote/sale; blocked (`403`) from financial statements | Pending Owner UAT |
| Cashier | `/admin/pos` | Open shift, split pay, receipt, close shift (`variance=0`) | Pending Owner UAT |
| Inventory / Warehouse Staff | `/admin/warehouses`, `/admin/goods-receipts`, `/admin/stock-transfers` | Receive GRN, transfer, count, inspect serials | Pending Owner UAT |
| Accountant | `/admin/finance/*` | CoA, journals, reversals, AR/AP, TB/P&L/BS/CF, GST working summary | Pending CA UAT |
| Delivery / Service Staff | `/admin/delivery-zones`, `/admin/warranty-claims`, `/admin/installations` | Confirm delivery, handle warranty/service tickets | Pending Owner UAT |
| Customer | `/`, `/shop`, `/cart`, `/checkout`, `/account/*`, `/build-pc` | Register, browse, checkout, track orders, returns | Pending Owner UAT |
