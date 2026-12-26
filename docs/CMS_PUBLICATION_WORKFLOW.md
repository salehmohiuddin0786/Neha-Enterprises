# Neha Enterprises — CMS Publication Workflow (Phase 2B)

1. **Draft First**: Every new CMS page, banner, ad, and offer starts in `draft` (never exposed publicly).
2. **Automatic Revisioning**: Saving a page via `POST /api/v1/admin/cms/pages` creates an incremented `cms_revisions` snapshot inside the same DB transaction.
3. **Safe Revision Restore**: `POST /api/v1/admin/cms/revisions/:revisionId/restore` restores the chosen snapshot **as `draft`** so editors can preview before re-publishing.
4. **Scheduling Window**: `GET /api/v1/cms/home` evaluates `start_at` / `end_at` in UTC against current server time (display conventions use `Asia/Kolkata`).
5. **URL Safety**: All CTA and navigation URLs pass `isSafeUrl()` (internal `/...` or `http(s)://` only; blocks `javascript:` and `//` open redirects).
6. **Zero Rebuild Required**: Published CMS changes reflect live on `GET /api/v1/cms/home` immediately.
