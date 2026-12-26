# Neha Enterprises — CMS Database Architecture (Phase 2B)

- **`cms_pages`**: Stores `homepage`, `info`, `policy`, and `landing` pages with `is_approved` flag (legal policies remain unapproved drafts until owner/legal sign-off), `status` (`draft`/`published`/`scheduled`/`archived`), `scheduled_at`, `published_at`.
- **`cms_sections`**: Ordered sections tied to `page_id` with `is_enabled`, `start_at`/`end_at`, CTA label/URL validation.
- **`cms_revisions`**: Immutable versioned JSON snapshots (`entity_type`, `entity_id`, `version_num`, `snapshot_json`, `created_by`, `note`).
- **`cms_navigation_items`**: Header, mega menu, mobile, and footer links with `is_protected` safeguard preventing accidental removal of critical account/checkout navigation.
- **`cms_banners`**: Separate `desktop_media_id`, `tablet_media_id`, and `mobile_media_id` FKs referencing validated `media_assets`.
- **`advertisements`**: Internal promotional placements only (zero third-party ad networks; checkout placements blocked by policy).
- **`offers_coupons`**: Persistent discount configuration matching Phase 1D promotion engine (no active fictional coupons seeded).
