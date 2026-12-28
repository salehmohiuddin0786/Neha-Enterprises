# Neha Enterprises — Phase 2D Security Audit

## Verified Controls
- **Server-Authoritative Commerce**: Client-submitted prices, discounts, tax rates, and totals are ignored on cart/checkout/POS endpoints (`phase2d.test.js` verified).
- **Cross-Customer Isolation**: Authenticated Customer A cannot view Customer B's orders (`404`, verified in `phase2d.test.js`).
- **Context Separation**: Customer HttpOnly cookie (`neha_cust_sid`) cannot access admin endpoints (`401`, verified in both Jest and Playwright).
- **CSRF Protection**: State-changing mutations require double-submit `X-CSRF-Token` matching the context cookie.
- **Webhook Security**: HMAC-SHA256 verified with `crypto.timingSafeEqual` + event-key idempotency.
- **PII Protection**: Customer listing masks PII unless authorized; zero passwords/tokens/raw IMEIs exposed.
- **Bug Found & Fixed During Phase 2D Browser QA**:
  - `components/admin/AdminProvider.js` previously hydrated only `localStorage` demo sessions, ignoring real HttpOnly backend admin cookies after `/admin/login`. Fixed via `GET /api/v1/admin/auth/me` hydration + `hydrateBackendAdminSession`.
  - `components/admin/AdminAuthViews.js` previously rendered synthetic demo quick-login buttons in backend mode. Hidden when `NEXT_PUBLIC_AUTH_MODE=backend` so backend mode never falls back to fake admin auth.
- **Known Carried Advisory**: `next@15.5.31` bundles `postcss <=8.5.22` (4 GHSAs; build-time CSS tool). Fix requires breaking `next@16.5.3` upgrade (tracked for Phase 2F).
- **Production Note**: Frontend route guards remain UX guards only; production security is enforced exclusively by Express backend middleware.
