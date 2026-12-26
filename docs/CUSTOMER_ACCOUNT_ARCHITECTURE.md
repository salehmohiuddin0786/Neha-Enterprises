# Neha Enterprises — Customer Account Architecture

## Shared Shell & Reuse

- All `/account/*` pages wrap inside [AccountShell.js](file:///g:/Usama/Usama/Neha%20enterpises/components/account/AccountShell.js):
  - **Desktop**: Grouped sidebar navigation, active highlighting, unread notification badge, synthetic profile avatar, Sign Out button.
  - **Mobile**: Compact avatar header + collapsible account menu drawer + existing storefront bottom nav.
  - **Unauthenticated UX**: Graceful preview guard linking to `/login?next=<encoded-path>` (not production security).
- Zero duplication: `/account/wishlist` reuses `WishlistPageClient.js`, `/account/pc-builds` reuses `savedPcBuilds` + `pcCompatibilityEngine.js`, `/account/orders` reuses `orderWorkflow.js` + `orderCalculationEngine.js`, `/account/addresses` reuses `validateAddressObject`, and `/account/documents` links directly to A4 print previews.

## Account-Scoped Storage

Every private account slice (`addresses`, `notifications`, `support`, `enquiries`, `refunds`, `preferences`) uses `getAccountStorageKey(accountId, slice)` (`neha_v3_acct_<id>_<slice>`) in versioned `localStorage`, strictly preventing cross-account data leakage when switching synthetic accounts (`demo-acct-aarav` vs `demo-acct-meera`).
