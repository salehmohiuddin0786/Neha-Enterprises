# Neha Enterprises — Shared State Architecture (Phase 1C)

## Single Source of Truth

All client-side commerce state lives inside one React Context provider: [components/providers/StoreProvider.js](file:///g:/Usama/Usama/Neha%20enterpises/components/providers/StoreProvider.js). Zero duplicate stores exist.

## Versioned `localStorage` Keys (`SCHEMA_VERSION = 1`)

Managed exclusively through [lib/storage.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/storage.js) (`{ version, updatedAt, data }`), which safely handles corrupted JSON, schema version mismatches, legacy unversioned arrays, SSR execution, and private-mode quota failures.

| Key | State Slice | Notes |
|---|---|---|
| `neha_v3_cart` | `cartItems` | Keyed by `buildCartItemKey(productId, variantLabel)`; synced across `CartDrawer`, `/cart`, `/checkout` |
| `neha_v3_wishlist` | `wishlistIds` | Deduplicated string IDs; synced across `WishlistDrawer` and `/wishlist` |
| `neha_v3_compare` | `compareItems` | Max 4 deduplicated items; synced across `CompareTray` and `/compare` |
| `neha_v3_recent_searches` | `recentSearches` | Max 6 terms; read-before-write prevents hydration races |
| `neha_v3_recently_viewed` | `recentlyViewedSlugs` | Max 8 slugs; read-before-write prevents hydration races |
| `neha_v3_selected_variants` | `selectedVariants` | Map of `productId → variantLabel` |
| `neha_v3_pc_build_current` | `currentPcBuild` | Active PC builder profile, budget, name, fixtureMode and 15 slot map |
| `neha_v3_pc_builds_saved` | `savedPcBuilds` | Saved builds supporting save, rename, duplicate, load/edit, delete |

## Hydration Race Prevention

1. Writes from persistence `useEffect` hooks are guarded behind `hydratedRef.current` so default initial values never overwrite stored data on mount.
2. Imperative actions triggered during child mount effects (`recordRecentlyViewed`, `addRecentSearch`) read current `localStorage` directly inside state updaters.

## Shared Cart Calculation Engine

`CartDrawer`, `/cart`, and `/checkout` all consume `cartSummary` computed via [lib/cartMath.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/cartMath.js). Taxes, delivery charges, and coupon discounts intentionally remain `null` until backend integration.
