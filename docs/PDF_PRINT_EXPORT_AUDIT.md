# Neha Enterprises — PDF, Print & Export Audit (Phase 2E)

- **Trial Balance CSV Export**: `GET /api/v1/admin/finance/trial-balance?format=csv` verified live in `backend/tests/phase2e.test.js` with **CWE-1236 spreadsheet formula injection neutralization** (`'` prefix on `=`, `+`, `-`, `@`, `\t`, `\r`).
- **Existing Exports & A4 PDFs**: Frontend CSV neutralization (`phase1g.test.mjs`) and headless Chrome A4 PDF layouts from Phase 1G remain intact.
- **Untested / Deferred**: Physical A4 / A5 / 58mm / 80mm thermal printer calibration requires owner hardware (deferred to Phase 2F).
