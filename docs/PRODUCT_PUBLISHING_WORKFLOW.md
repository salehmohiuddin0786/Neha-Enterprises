# Neha Enterprises — Product Media & Publishing Workflow (Phase 3B)

- **Media Onboarding**: Existing Phase 2B magic-byte upload API (`POST /admin/media/upload`) and attachment API (`POST /admin/products/:id/media`) store validated local images cleanly without downloading copyrighted internet images. Products without real photos use the approved `image-unavailable.svg` placeholder.
- **Publishing Workflow**: Existing lifecycle states (`draft`, `active`, `inactive`, `archived`) and publish/archive/restore endpoints (`POST /admin/products/:id/{publish,archive,restore}`) prevent invalid/unapproved drafts from appearing publicly and never expose supplier cost or internal margins.
