# Neha Enterprises — Excel Import End-to-End Verification (Phase 4G)

Verified strictly in isolated `neha_enterprises_test` using an in-memory synthetic `.xlsx` workbook generated via `exceljs` inside [phase4.test.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/tests/phase4.test.js):

1. `POST /admin/onboarding/import/inspect` → `200`, read-only worksheet name (`Products`), `rowCount: 1`.
2. `POST /admin/products/import` (`mode=preview`) → `200`, **`0` products created** in MySQL.
3. `POST /admin/products/import` (`mode=commit`) → `201`, **`1` product created** cleanly in MySQL.
4. Re-upload identical `.xlsx` (`mode=commit`) → **`422 Unprocessable Entity`**, duplicate SKU strictly rejected (**count remains `1`**).
5. Cleaned up synthetic product, price, import job, and category in `afterAll`.

Real Zeshaan / owner product file remains **not present / not imported** pending owner supply & approval.
