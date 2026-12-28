# Neha Enterprises — Phase 2F Baseline Audit

- **Prior Checkpoint**: `1d8ae7b` (Phase 2E)
- **Databases Verified**: `neha_enterprises_dev` (`111` tables, `7` migrations, `0` products, `0` orders, `0` journals, `0` CoA rows) and `neha_enterprises_test` (`111` tables, `7` migrations).
- **Pre-Phase 2F Backup**: `scratch/backups/neha_enterprises_dev_pre_2f.sql` (`579,616 B`).
- **OpenAPI Paths**: `150`.
- **Discovered App Routes (`app/**/page.js`)**: **`182`** (`166` static + `16` dynamic).
- **Prior Docs**: `194` markdown files.
- **Root-Cause Defect Discovered in Phase 2F.0**:
  - `backend/src/services/sessionService.js` set `path: "/api/v1"` on the non-HttpOnly double-submit CSRF cookies (`neha_adm_csrf`, `neha_cust_csrf`), making them unreadable via `document.cookie` on frontend pages (`/admin/*`, `/cart`, `/checkout`). **Fixed**: HttpOnly session cookie stays scoped to `path: "/api/v1"`; readable CSRF cookie now uses `path: "/"`.
