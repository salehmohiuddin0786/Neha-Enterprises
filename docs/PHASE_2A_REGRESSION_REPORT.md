# Neha Enterprises — Phase 2A Regression Report

## 1. Frontend Unit Tests (`node --test`)
Command: `node --test tests/phase1c.test.mjs tests/phase1d.test.mjs tests/phase1e.test.mjs tests/phase1f.test.mjs tests/phase1g.test.mjs`  
Result: **`36 / 36 PASS` (`213ms`, `0` failed)**.

## 2. Frontend Production Build (`npm run build`)
Result: **PASS (`31s`)** — `245 / 245` static HTML pages generated, `103 kB` shared First Load JS, `0` build errors after adding `lib/apiClient.js` and optional `NEXT_PUBLIC_AUTH_MODE=backend` auth hooks.

## 3. Playwright Storefront Regression (`http://localhost:3018`)
| Route | HTTP | Overflow | Result |
| --- | --- | --- | --- |
| `/` | `200` | `0px` | PASS |
| `/shop` | `200` | `0px` | PASS |
| `/build-pc` | `200` | `0px` | PASS |
| `/cart` | `200` | `0px` | PASS |
| `/checkout` | `200` | `0px` | PASS |
| `/products/modular-fabric-sofa-3-2` | `200` | `0px` | PASS |

No regressions introduced in any Phase 1A–1G route or engine.
