# Neha Enterprises — Phase 4 Security & Load Test Report

## Security Headers (`next.config.mjs`)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy-Report-Only` configured compatibly with Google Fonts, animations, local images, and admin UI.
- `Cache-Control: no-store, no-cache, must-revalidate, private` on `/(admin|account|checkout|cart|login|register)(.*)`.

## Measured Concurrent Load Probe (Local In-Process Express, `30` Parallel Requests)
- Run 1 (`task-1911`): `requests=30`, `errors=0`, `avgMs=72`, `p95Ms=80`, `maxMs=81`.
- Run 2 (isolated `phase4.test.js`): `requests=30`, `errors=0`, `avgMs=56`, `p95Ms=62`, `maxMs=63`.
*(Synthetic local baseline only — does not substitute for production staging load testing.)*

## Carried Dependency Advisories
- Frontend: `2` (`1` moderate, `1` high, `0` critical — `next@15.5.31` / `postcss`).
- Backend: `5` (`2` moderate, `3` high, `0` critical — `zod@4`, `exceljs`/`unzipper`, `uuid`).
- No unapproved breaking upgrades executed.
