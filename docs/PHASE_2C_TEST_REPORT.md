# Neha Enterprises — Phase 2C Test Report

## 1. Backend Integration Suite (`Jest` + `Supertest` on `neha_enterprises_test`)
Result: **`3 / 3 Suites | 21 / 21 Tests PASS` (`23.13s`, `0` failed)**
- `tests/phase2a.test.js`: `9 / 9 PASS`
- `tests/phase2b.test.js`: `7 / 7 PASS`
- `tests/phase2c.test.js`: `5 / 5 PASS`:
  - **Mandatory Valuation**: FIFO (`₹12,400` issued / `₹9,600` remaining) & Weighted-Average (`₹13,200` issued / `₹8,800` remaining) + exact landed-cost allocation (`10000p` total exact).
  - **IMEI Luhn + AES-256-GCM**: Valid IMEI passes, bad checksum rejected, ciphertext omits plaintext, round-trip decrypt matches.
  - **Mandatory Reconciliation**: Source Physical `23`, Dest Physical `4`, Total Physical `27`, Reserved `3`, Damaged `2`, Available `22`, In-Transit `0`. Public availability masks warehouse qty & costs.
  - **Concurrent Reservation Race**: `Promise.all` (`15 + 15` vs `18` available) → `[201, 409]`, zero overselling.
  - **Serial/IMEI RBAC + Quality Inspection + Stock Count**: Masked by default, `sales` denied `reveal=true` (`403`), owner `reveal=true` audited, duplicate IMEI blocked (`409`), inspection transitions `quality_hold` → `in_stock`, stock count records `expected: 4, counted: 5, variance: 1` without overwriting balances.

## 2. Real-Browser Successful Backend Auth (Playwright + System Chrome, Same-Site `127.0.0.1:3020` ↔ `127.0.0.1:5050` on `neha_enterprises_test`)
- `customerRegisterViaBrowser`: **`true`**
- `httpOnlySessionMeAfterRegister`: **`true`**
- `csrfLogoutOk`: **`true`**
- `meAfterLogout401`: **`true`**
- `customerLoginNavigatedToAccount`: **`true`**
- `meAfterBrowserLogin200`: **`true`**
- `sessionPersistedOnRefresh`: **`true`**
- `customerBlockedFromAdminApi`: **`true`** (`401`)
- `openapiPaths`: **`87`**

## 3. Honest Untested Scope
- Multi-step procurement browser UI click-throughs across all 138 admin routes await full form cutover (backend APIs verified via Jest/Supertest).
- Physical barcode scanners, thermal/laser printers, Firefox, WebKit, and manual screen readers remain untested in backlog.
