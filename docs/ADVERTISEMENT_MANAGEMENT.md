# Neha Enterprises — Advertisement Management (Phase 2B)

- **Scope**: Internal promotional campaigns only (homepage hero, announcement bar, promo cards, category pages, product listings, mobile promos). **Zero external ad networks.**
- **Checkout Protection**: `POST /api/v1/admin/advertisements` explicitly rejects any placement containing `"checkout"` (`400`) to keep checkout distraction-free.
- **Lifecycle**: `draft` → `scheduled` / `published` → `paused` → `archived`, prioritized by integer `priority DESC`.
- **URL & Asset Safety**: Destination URLs validated via `isSafeUrl()`; media linked via FK to validated `media_assets`.
- **Audit Logging**: Every ad creation writes an `audit_logs` record.
