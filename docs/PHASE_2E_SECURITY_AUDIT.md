# Neha Enterprises — Phase 2E Security Audit

## Verified Controls
- **Server-Side Financial RBAC**: Sales staff blocked (`403`) from `trial-balance` and sensitive financial statements (`phase2e.test.js`).
- **Immutability & Idempotency**: Posted journals cannot be edited; duplicate `idempotency_key` returns existing record cleanly; corrections require reversal vouchers (`REV-*`).
- **Period Locking**: Locked/closed accounting periods reject backdated entries (`409`).
- **Negative Cash & Overdraft Guards**: Outgoing transfers/expenses exceeding balance are blocked unless `allow_overdraft = 1` (`409`).
- **CWE-1236 Defense**: Trial balance CSV export neutralizes leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Schema Integrity Bug Fixed**: Added additive migration `20261228000700` to extend `accounting_event_outbox.status` ENUM cleanly to include `processing`, `posted`, `failed`, and `dead_letter` (while preserving `processed`).

## Production Dependency Advisories (`npm audit --omit=dev`, honestly reported)
- **Frontend**: `2` total (`1` moderate, `1` high, `0` critical) — carried `next@15.5.31` / `postcss <=8.5.22`; breaking upgrade to `next@16.5.3` deferred pending explicit approval.
- **Backend**: `10` total (`7` moderate, `3` high, `0` critical) — no breaking upgrades executed without explicit approval; scheduled for Phase 2F remediation plan.
