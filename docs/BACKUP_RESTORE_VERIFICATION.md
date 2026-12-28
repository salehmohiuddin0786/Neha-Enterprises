# Neha Enterprises — Backup & Restore Verification (Phase 2F)

## Backup Artifact
- Path: `scratch/backups/neha_enterprises_dev_pre_2f.sql`
- Size: **`579,616 bytes`**
- Method: `mysqldump --single-transaction --routines --triggers neha_enterprises_dev` (MySQL `9.1.0`)

## Isolated Recovery Test (`neha_enterprises_recovery_check`)
- Created separate temporary database **`neha_enterprises_recovery_check`** (never touched `neha_enterprises_dev` or any unrelated database).
- Restored full dump and verified exact parity:
  - Tables: **`111`** (matches `neha_enterprises_dev`)
  - Roles: **`9`**
  - Permissions: **`152`**
  - Categories: **`58`** (`9` root + `49` canonical subcategories)
- Zero plaintext secrets written to Git or reports.
