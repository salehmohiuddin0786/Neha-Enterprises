# Neha Enterprises — Phase 2F Regression Report

- **Backend Jest (`NODE_ENV=test`)**: **`5/5` suites, `31/31` tests PASS** (`phase2a`, `phase2b`, `phase2c` `16.874s` isolated, `phase2d`, `phase2e` — zero contention!).
- **Frontend Unit Regression (`node --test`)**: **`36/36` PASS** (`241.7ms`).
- **Backup Restoration**: `neha_enterprises_dev_pre_2f.sql` (`579,616 B`) restored into `neha_enterprises_recovery_check` → exact parity (`111` tables, `9` roles, `152` perms, `58` categories).
- **Database Purity**: `neha_enterprises_dev` untouched (`0` products, `0` orders, `0` journals, `0` CoA rows).
- **Notice**: `neha_enterprises_recovery_check` temp DB remains isolated alongside dev/test (never dropped automatically per non-destructive policy).
