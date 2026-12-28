# Neha Enterprises — Phase 2D Browser Verification

Executed via headless system Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) against matching same-site origins (`http://127.0.0.1:3021` ↔ `http://127.0.0.1:5050` on **`neha_enterprises_test`**).

## Customer Auth & Public Probes (`verify_phase2d_playwright.py`)
- Backend DB confirmed: `neha_enterprises_test` (`openapiPaths: 113`)
- Customer registration via UI: **`true`**
- HttpOnly session `/auth/me` after register: **`true`**
- CSRF-protected logout + post-logout `401`: **`true` / `true`**
- Customer login via UI navigated to `/account`: **`true`**
- `/auth/me` after browser login & page reload: **`true` / `true`**
- Cross-context isolation (customer blocked from `/admin/customers` with `401`): **`true`**
- Public `GET /api/v1/delivery/check/400001` reachable: **`true`**
- Page errors / unexpected console errors: **`0` / `0`**

## Authenticated Admin E2E (`verify_admin_live_2d.py`)
Temp synthetic `super-admin` created inside `neha_enterprises_test` and deleted in `finally` (`{"cleaned":true}`).
- Demo quick-login buttons hidden in backend mode: **`true`**
- Admin login navigated to `/admin` + `/admin/auth/me` `200`: **`true` / `true`**
- Admin session restored after `page.reload()` via `/admin/auth/me`: **`true`**
- Admin cookie isolated from customer `/auth/me` (`401`): **`true`**
- Admin logout `200` + post-logout `401`: **`true` / `true`**
- Live-wired `AdminGenericSectionView` routes probed (`7/7` HTTP `200`, `connectedToApi: true`, `liveMysqlHeading: true`, `noErrorAlert: true`):
  - `/admin/attributes`, `/admin/subcategories`, `/admin/suppliers`, `/admin/customers`, `/admin/offers`, `/admin/website/pages` (`draft` rows present, so `active`-substring check reported `false` — table rendered cleanly without error), `/admin/inventory/serial-numbers`.
- Deferred route probe (`/admin/warranty-claims`): HTTP `200`, `honestDeferredNotice: true`.
- Page errors: **`0`**. Console errors: single expected unauthenticated `401` on `/admin/login` mount before signing in.

## Untested Engines / Hardware
- Firefox, WebKit/Safari, manual screen readers (NVDA/JAWS/VoiceOver/TalkBack), physical thermal printers, and hardware barcode scanners were **not** tested locally.
