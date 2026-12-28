# Neha Enterprises — Production Database Security & Migration Procedure (Phase 4E)

- **Least-Privilege Accounts**: Never use MySQL `root` for runtime; separate `app_runtime`, `migration`, and `backup` accounts (`validateProductionEnv.js` rejects `root`, `_dev`, `_test`, and `recovery`).
- **Safe Migration Workflow**:
  1. Confirm target database identity (`SELECT DATABASE()`).
  2. Record `SequelizeMeta` history.
  3. Capture & verify `mysqldump --single-transaction --routines --triggers` backup.
  4. Review pending additive migrations (never edit historical migrations).
  5. Apply with `npm run migrate` (no `sync({ force/alter })`, no `DROP`, no `TRUNCATE`).
  6. Verify schema parity & zero data loss before restarting services.
- **Backup Automation**: `scripts/windows/backup-database.bat` preserves existing backups without auto-deletion; retention pruning requires explicit owner policy.
- **Disaster Recovery**: Verified recovery into isolated `neha_enterprises_recovery_check` in Phase 2F (`111` tables, `9` roles, `152` perms, `58` categories). Never overwrite `neha_enterprises_dev` during restore tests.
