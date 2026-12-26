# Neha Enterprises — Database Safety Policy

1. **Migrations Only**: Every schema change uses versioned Sequelize migrations inside `backend/migrations/`.
2. **Strictly Prohibited Operations**:
   - `sequelize.sync({ force: true })`
   - Uncontrolled `sequelize.sync({ alter: true })`
   - `DROP DATABASE` / `DROP TABLE` on dev or production
   - `TRUNCATE` on business, ledger, or audit tables
   - Modifying unrelated databases on the shared MySQL instance
3. **Least-Privilege Access**: Normal app execution never uses `root`. `neha_dev_app` has no `DROP` privilege.
4. **Non-Destructive Rollback**: `20261226000100-create-foundation-tables.js`'s `down()` intentionally throws to guard against accidental table deletion; rollbacks of populated DBs require reviewed compensating migrations + verified backups first.
5. **Test Isolation**: Automated tests target `neha_enterprises_test` exclusively and delete only rows tagged by their own run ID.
6. **Monetary Integrity**: All currency stored as integer **paise** (`BIGINT`); `FLOAT`/`DOUBLE` prohibited for financial columns.
7. **Timestamps**: Stored in **UTC** (`DATETIME(3)`), displayed in `Asia/Kolkata` where appropriate.
