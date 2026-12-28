# Neha Enterprises — Production Deployment Checklist & Rollback Plan (Phase 4H)

## Pre-Deployment Checklist (Do NOT Deploy Until All Checked)
- [ ] Approved production domain, TLS certificate, and hosting provider selected by owner.
- [ ] Separate production MySQL DB & least-privilege accounts created (`DB_USER != root`).
- [ ] `node backend/src/config/validateProductionEnv.js` exits `0` with real secrets injected outside Git.
- [ ] Pre-migration backup verified + additive migrations `000100`–`000700` applied.
- [ ] `/admin/setup` all 10 stages saved and approved; `/admin/readiness` confirms no unintended blockers.
- [ ] CA-approved inventory valuation policy (`fifo` vs `weighted_average`) & GST/HSN rates locked.
- [ ] Approved Excel catalogue imported & verified; real product photography uploaded.
- [ ] Legal policies reviewed and published; external provider credentials configured if enabled.
- [ ] Security approval resolved for `next@16.5.3` / `zod@4.6.7` & upstream `exceljs`/`uuid`.
- [ ] Hardware acceptance completed (laser/thermal printers, barcode scanners, cash drawer).

## Rollback Plan
1. Stop tracked Neha Enterprises services via `scripts/windows/stop-production.bat` (or `systemctl stop`).
2. Restore previous Git commit (`git checkout <prev-tag>`) and rebuild cleanly (`build-production.bat`).
3. Never run destructive `down()` migrations; restore pre-migration SQL dump into a fresh/verified database if schema rollback is required.
4. Confirm `/api/v1/ready` and `/api/v1/admin/system/health` return healthy before re-enabling traffic.
