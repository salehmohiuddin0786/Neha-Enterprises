# Neha Enterprises — Product API Reference & CMS/Ads Architecture (Phase 2B)

See full interactive schema at `/api/docs` (dev only; **`65` OpenAPI paths total** — `27` Phase 2A + `38` Phase 2B).

## Admin Endpoints Summary
- **Taxonomy**: `GET/POST /admin/categories`, `PATCH /admin/categories/:id`, `POST /admin/categories/:id/archive`, `GET/POST /admin/brands`, `PATCH /admin/brands/:id`, `GET/POST /admin/attributes`.
- **Products & Pricing**: `GET/POST /admin/products`, `GET/PATCH /admin/products/:id`, `POST .../publish|archive|restore|duplicate|variants|media`, `PUT .../pricing`, `GET .../price-history`.
- **Bulk I/O**: `GET /admin/products/import-template`, `POST /admin/products/import`, `GET /admin/products/export`.
- **Media**: `GET /admin/media`, `POST /admin/media/upload`, `POST /admin/media/:id/archive`.
- **CMS, Banners, Ads, Offers**: `GET/POST /admin/cms/pages`, `GET /admin/cms/revisions/:entityType/:entityId`, `POST /admin/cms/revisions/:revisionId/restore`, `GET/POST /admin/cms/navigation`, `GET/POST /admin/banners`, `PATCH /admin/banners/:id`, `GET/POST /admin/advertisements`, `PATCH /admin/advertisements/:id`, `GET/POST /admin/offers`.
