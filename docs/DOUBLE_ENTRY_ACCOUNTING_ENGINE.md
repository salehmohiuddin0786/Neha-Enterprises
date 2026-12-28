# Neha Enterprises — Double-Entry Accounting Engine (Phase 2E)

Source of truth: [accountingService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/accountingService.js).

## Enforced Invariants
1. **Integer paise strictly** — zero floating-point rounding drift.
2. **Total Debit === Total Credit** — unbalanced entries are rejected (`400`).
3. **Single-sided lines** — negative values or lines carrying both debit and credit are rejected.
4. **Active account check** — missing or inactive accounts cannot be posted.
5. **Open period check** — backdated entries in `locked`/`closed` periods are rejected (`409`).
6. **Idempotency** — unique `idempotency_key` prevents duplicate postings.
7. **Immutability** — posted journals are never edited or deleted; corrections use `reverseJournalEntry` (`REV-*` reversal vouchers).

Supported voucher types: `journal`, `receipt`, `payment`, `contra`, `adjustment`, `opening`, `reversal`, `credit_note`, `debit_note`.
