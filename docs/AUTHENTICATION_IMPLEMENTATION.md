# Neha Enterprises — Authentication & Session Architecture (Phase 2A)

## 1. Identity & Password Security
- **Unified `users` Table**: Supports `customer`, `staff`, or `both` without duplicate identity stores.
- **Hashing**: `bcryptjs` (pure JS, cost factor `BCRYPT_ROUNDS=12`, minimum clamped to `10`). Plaintext passwords are never stored, logged, returned, or audited.
- **Password Policy**: 8–128 chars, at least 1 uppercase, 1 lowercase, 1 number.
- **Anti-Enumeration**: Invalid logins and forgot-password requests return uniform messages.

## 2. Server-Managed HTTP-Only Sessions (`auth_sessions`)
- **Token Storage**: 32-byte CSPRNG opaque tokens sent via cookie; only SHA-256 `token_hash` is persisted in MySQL.
- **Strict Context Isolation**:
  - Customer: `neha_cust_sid` (`HttpOnly`, `SameSite=Lax`, `Path=/api/v1`) + `neha_cust_csrf`
  - Admin ERP: `neha_adm_sid` (`HttpOnly`, `SameSite=Lax`, `Path=/api/v1`) + `neha_adm_csrf`
  - Customer sessions are **explicitly rejected** on `/api/v1/admin/*`; customer accounts cannot sign in via `/api/v1/admin/auth/login`.
- **CSRF Protection**: Double-submit pattern — mutating requests (`POST`/`PUT`/`PATCH`/`DELETE`) verify `X-CSRF-Token` header against SHA-256 `csrf_token_hash` via `crypto.timingSafeEqual`.
- **Expiry & Revocation**:
  - Default TTL: `24h` customer / `8h` admin (`4h` in `.env.production.example`).
  - Logout revokes the session row immediately; password change/reset revokes all other active sessions.
- **Production Cookie Note**: `COOKIE_SECURE=true` is enforced whenever `NODE_ENV=production`.

## 3. External Providers Status
SMS OTP, email verification, password reset email, Google OAuth, and WhatsApp remain **disabled** (`services/providerAdapters.js`). Test adapters exist only under `NODE_ENV=test`.
