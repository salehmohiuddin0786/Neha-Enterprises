# Neha Enterprises — Database Baseline Audit (Phase 2A)

## 1. MySQL Environment Detected (Read-Only Inspection)
- **Service**: `wampmysqld64` (`Running`) — `G:\Usama\wamp64\bin\mysql\mysql9.1.0\bin\mysqld.exe`
- **Version**: **MySQL Community Server `9.1.0` (Win64)**
- **Port**: `3306` (`PID 3772`)
- **Server Default Charset**: `utf8mb4`
- **Unrelated Databases**: 27 existing databases detected — **none modified, queried, or dropped**.
- **Conflict Check**: Neither `neha_enterprises_dev` nor `neha_enterprises_test` existed previously.

## 2. Provisioned Databases & Least-Privilege Accounts
| Database | App User | Privileges | Purpose |
| --- | --- | --- | --- |
| `neha_enterprises_dev` | `neha_dev_app@127.0.0.1` / `@localhost` | `SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES` (**no `DROP`**) | Local development |
| `neha_enterprises_test` | `neha_test_app@127.0.0.1` / `@localhost` | Same + `DROP` (test DB only) | Automated Jest/Supertest suite |

- **Production Database**: Intentionally **not** created in Phase 2A.
- **Root Account**: Never used as normal application database user.
- **Credentials**: Generated via CSPRNG `crypto.randomBytes(24).toString('base64url')` and written **only** to gitignored `backend/.env`.

## 3. Verified Schema State After Migration & Double-Seed
- **Tables Created**: `12` foundation tables + `SequelizeMeta` = **`13`** tables (InnoDB, `utf8mb4` / `utf8mb4_0900_ai_ci`, UTC `DATETIME(3)`).
- **Seed Verification (Idempotent — run twice)**:
  - `roles`: **`9`**
  - `permissions`: **`152`** (`19` modules × `8` actions)
  - `role_permissions`: **`358`** mappings
  - `business_settings`: **`14`** (no fictional commercial contact details or GSTIN)
- **Second seed run time**: `0.200s` (dev) / `0.198s` (test), **0 duplicates**.
