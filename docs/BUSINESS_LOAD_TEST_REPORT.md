# Neha Enterprises — Business-Operation Load Test Report (Phase 5)

Executed strictly against isolated `neha_enterprises_test` inside [phase5.test.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/tests/phase5.test.js) (never against public/production infrastructure).

## Real Measured Results (`0` Errors Across All Endpoints)

| Endpoint & Concurrency | Requests | Errors | Avg (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (RPS) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `GET /api/v1/products` @ 10 | 10 | `0` | 107 | 107 | 114 | 114 | 114 | 87 |
| `GET /api/v1/products` @ 30 | 30 | `0` | 247 | 252 | 304 | 304 | 304 | 99 |
| `GET /api/v1/products` @ 50 | 50 | `0` | 353 | 357 | 464 | 466 | 466 | 107 |
| `GET /api/v1/products` @ 100 | 100 | `0` | 837 | 914 | 1183 | 1185 | 1185 | 84 |
| `GET /api/v1/categories` @ 30 | 30 | `0` | 98 | 97 | 100 | 100 | 100 | **300** |
| `GET /api/v1/admin/dashboard/summary` @ 20 | 20 | `0` | 326 | 315 | 377 | 377 | 377 | 53 |
| `GET /api/v1/admin/finance/trial-balance` @ 20 | 20 | `0` | 408 | 418 | 431 | 432 | 432 | 46 |

## Concurrency Safety
- **10-way stock reservation race** (`qty=5` against `stock=5`): **`1 × 201`, `9 × 409`** (`physical=5, reserved=5, available=0`, **zero overselling, zero deadlocks**).
- Note: Synthetic local single-host Express+MySQL baseline; does not replace pre-launch staging load tests on target hosting hardware.
