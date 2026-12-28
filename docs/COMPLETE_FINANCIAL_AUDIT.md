# Neha Enterprises — Complete Financial & Worker Audit (Phase 2F)

## Financial Engine Verification (`backend/tests/phase2e.test.js`)
- Exact isolated Section 29 scenario PASS: Net Sales `₹60,000`, COGS `₹40,000`, Gross Profit `₹20,000`, Opex `₹5,000`, **Net Profit `₹15,000`**, GST Input `₹18,000` / Output `₹10,800` / Net **`-₹7,200` credit**, TB diff **`0`**, BS diff **`0`**, AR remaining **`₹30,800`**.
- Controls verified: unbalanced journal `400`, duplicate idempotency block, immutable posted entries + reversal voucher, negative cash guard `409`, locked period backdated guard `409`, excess AR allocation `409`, bank statement match, CWE-1236-safe CSV Trial Balance export.

## Worker Reliability Verification (`workersService.js`)
- Accounting outbox worker: `FOR UPDATE SKIP LOCKED`, exponential backoff, retry limit, dead-letter queue, idempotent posting (`outbox:<event_key>`).
- Stock reservation expiry worker: `FOR UPDATE`, protects confirmed/paid orders, reuses Phase 2C `postStockMovement` (`release_reserve`).
- Notification queue worker: marks `in_app` delivered; keeps external channels honestly in `disabled_provider`.
- Outbox ENUM schema fixed cleanly via migration `20261228000700`.
