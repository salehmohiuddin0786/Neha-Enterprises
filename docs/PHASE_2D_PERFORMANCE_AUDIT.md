# Neha Enterprises — Phase 2D Performance Audit

## Production Builds (Next.js `15.5.31`)

| Mode | Static Pages | Compile Time | Shared First Load JS | Errors |
| --- | ---: | ---: | ---: | ---: |
| Demo (`NEXT_PUBLIC_AUTH_MODE=demo`) | `245/245` | `21.3s` | `103 kB` | `0` |
| Backend (`NEXT_PUBLIC_AUTH_MODE=backend`, initial) | `245/245` | `19.0s` | `103 kB` | `0` |
| Backend (`NEXT_PUBLIC_AUTH_MODE=backend`, post-auth-fix) | `245/245` | `12.1s` | `103 kB` | `0` |

## Key Route First Load JS (Post-Auth-Fix Backend Build)
- `/` (Homepage): `204 kB` (`36.8 kB` route)
- `/shop`, `/search`, `/categories/*`: `177 kB`
- `/products/[slug]`: `173 kB`
- `/admin`: `146 kB` (`4.8 kB` route)
- `/build-pc`: `140 kB` (`11.1 kB` route)
- `/checkout`: `132 kB` (`8.98 kB` route)
- `/cart`: `128 kB` (`5.13 kB` route)
- `/admin/customers`, `/admin/suppliers`, `/admin/attributes`, etc. (`AdminGenericSectionView`): `152 kB` (`319 B` route)

Zero shared bundle regression (`103 kB` unchanged from Phase 1G).
