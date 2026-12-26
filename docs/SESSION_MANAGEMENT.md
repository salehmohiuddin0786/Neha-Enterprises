# Neha Enterprises — Session Management (Phase 2A)

- **Storage**: Server-side MySQL `auth_sessions` table storing **only SHA-256 hashes** (`token_hash`, `csrf_token_hash`). No JWTs or auth tokens are stored in browser `localStorage`.
- **Separate Contexts**:
  - Storefront customer: `neha_cust_sid` (`HttpOnly`, `SameSite=Lax`, `Path=/api/v1`) + `neha_cust_csrf` (readable by API client to populate `X-CSRF-Token`).
  - Admin ERP: `neha_adm_sid` (`HttpOnly`, `SameSite=Lax`, `Path=/api/v1`) + `neha_adm_csrf`.
- **CSRF Verification**: Double-submit pattern validated via `crypto.timingSafeEqual` on every `POST`/`PUT`/`PATCH`/`DELETE` request.
- **Lifecycle**:
  - Active session heartbeat updates `last_seen_at`.
  - Expired sessions transition to `status='expired'` and return `401`.
  - Logout marks `status='revoked'`, `revoked_reason='logout'`, and clears both cookies.
  - Password change/reset revokes all other active sessions for that user.
  - Users can list (`GET /auth/sessions`) and individually revoke (`DELETE /auth/sessions/:id`) own sessions.
