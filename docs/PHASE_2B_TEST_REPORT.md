# Neha Enterprises — Phase 2B Test Report

## 1. Backend Integration Suite (`Jest` + `Supertest` on `neha_enterprises_test`)
Command: `cd backend; $env:NODE_ENV="test"; npm test`  
Result: **`2 / 2 Suites | 16 / 16 Tests PASS` (`15.14s`, `0` failed)**

- **`tests/phase2a.test.js` (`9 / 9 PASS`)**: Health/DB readiness, public settings masking, RBAC seeds, mass-assignment block, bcrypt hashing, SQLi defense, CSRF, session cross-context separation, password-change revocation, expired session, rate limiting (`429`).
- **`tests/phase2b.test.js` (`7 / 7 PASS`)**:
  1. Pricing engine: distinct gross margin % (`20%`) vs markup % (`25%`), `selling > MRP` rejected, below-cost approval flag.
  2. Category CRUD, duplicate slug block (`409`), circular parent cycle blocked (`400`).
  3. Brand CRUD, duplicate guard (`409`), `javascript:` URL blocked (`400`).
  4. Secure media upload: unauth rejected (`401`), SVG rejected (`400`), fake-PNG magic bytes rejected (`400`), authentic PNG accepted (`201`), served with `X-Content-Type-Options: nosniff`.
  5. Product lifecycle: draft hidden publicly (`404`), duplicate SKU (`409`), variant combo uniqueness (`409`), referenced media archive blocked (`409`), referenced category archive blocked (`409`), publish → public allowlist omits `purchaseCostPaise` & `SECRET_INTERNAL_INSPECTION`, `availabilityStatus: "unknown"`, sales blocked from pricing (`403`), owner price update records history, slug change returns `redirectToSlug`, CSV export neutralizes `=FormulaPhone` (CWE-1236) & exposes cost only to owner, archive removes from public (`404`).
  6. Transactional CSV bulk import: invalid batch aborts all-or-nothing (`422`, `0` rows committed), valid CSV commits (`201`).
  7. CMS page revisions + restore as draft, scheduled banners, internal ads (`checkout_sidebar` blocked `400`), `/api/v1/cms/home`, offers validation (`150%` blocked `400`).

## 2. Real-Browser Verification (Playwright + System Chrome, Backend Auth Mode)
- `GET /api/v1/ready` → `neha_enterprises_dev`
- `GET /api/v1/categories` → `9` root + `49` unique subcategories
- `GET /api/v1/products` → `0` fictional products in dev DB
- `GET /api/v1/cms/home` → `200`
- `GET /api/v1/openapi.json` → **`65` paths**
- Invalid customer login in backend mode shows backend error & stays on `/login` (**no silent demo fallback**).
- Admin login renders **`Sign In (Backend)`** & rejects invalid credentials without falling back to demo session.

## 3. Honest Disclosure of Untested Items
- Full authenticated admin UI click-through mutations across every CMS/Media/Import screen in browser mode are still backed by API tests (`phase2b.test.js`) rather than 7 separate full-stack browser journeys; Admin screens will cut over cleanly as remaining `AdminGenericSectionView` previews are retired.
- Firefox, WebKit, physical printers, and screen readers remain untested in backlog.
