# Neha Enterprises — Phase 2F Performance Audit

- **Homepage DOM Ready (synthetic local lab)**: **`167 ms`**.
- **Production Builds (`next build`, Next.js `15.5.31`)**:
  - Demo mode: `25.5s` compile (`50s` total), `245/245` static pages, **`103 kB`** shared First Load JS, `0` errors.
  - Backend mode (isolated test target `5052`): `19.8s` compile (`44s` total), `245/245` static pages, **`103 kB`** shared First Load JS, `0` errors.
- **Route Bundles**: `/` `204 kB`, `/shop` `177 kB`, `/products/[slug]` `173 kB`, `/admin` `147 kB`, `/admin/finance/*` `137 kB`, `/admin/suppliers/new` `155 kB`, `/build-pc` `140 kB`, `/checkout` `132 kB`, `/cart` `128 kB`.
- **Database Indexes & Concurrency**: Targeted indexes across inventory & accounting tables; `FOR UPDATE SKIP LOCKED` batched outbox worker; single-query SQL report aggregations.
