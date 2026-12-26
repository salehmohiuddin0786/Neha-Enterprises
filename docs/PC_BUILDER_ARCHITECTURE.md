# Neha Enterprises — PC Builder Architecture (Phase 1C)

## Separation of Concerns

| Layer | File | Responsibility |
|---|---|---|
| Configuration | [lib/pcBuilderConstants.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/pcBuilderConstants.js) | 10 build modes, 6 budget preset ranges, 15 component slots, default power margin settings |
| Rules & Power Engine | [lib/pcCompatibilityEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/pcCompatibilityEngine.js) | Pure JS compatibility checks (16 rules), power estimation, budget calculations |
| Saved Build CRUD | [lib/pcBuildStorage.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/pcBuildStorage.js) | Pure JS create/rename/duplicate/delete helpers |
| Technical Test Fixtures | [data/pcCompatibilityFixtures.js](file:///g:/Usama/Usama/Neha%20enterpises/data/pcCompatibilityFixtures.js) | Strictly isolated non-commercial fixtures (`isTestFixture: true`, `forSale: false`) |
| Shared Persistence | [components/providers/StoreProvider.js](file:///g:/Usama/Usama/Neha%20enterpises/components/providers/StoreProvider.js) | Versioned `localStorage` persistence for `currentPcBuild` and `savedPcBuilds` |
| UI Layer | [components/pc-builder/PcBuilderClient.js](file:///g:/Usama/Usama/Neha%20enterpises/components/pc-builder/PcBuilderClient.js) | Interactive modes, budget slider, 15 slots, picker modal, inline compare, summary, print/share/quote |
| Route Entry | [app/build-pc/page.js](file:///g:/Usama/Usama/Neha%20enterpises/app/build-pc/page.js) | Static Next.js App Router page |

## Key Safety Guarantees

- **Zero fabricated commercial inventory**: By default, `/build-pc` reads strictly from `ALL_PRODUCTS` (`data/products.js`). Slots without real SKUs render designed empty states.
- **Explicit sandbox toggle**: Reviewers can opt into `Load Technical Test Fixtures` to exercise every compatibility conflict, warning, missing-spec state, and power calculation interactively without polluting `/shop`, `/search`, or `/categories/*`.
- **Compatibility-gated cart action**: `canAddToCart` is strictly `false` when required slots are missing or any rule reports `incompatible`.
- **Honest power estimation**: Uses `safetyMarginMultiplier: 1.25`, `overheadWatts: 55`, `roundUpToWatts: 50`, and respects GPU `recommendedPsuWatts` where available. Missing TDP/wattage values return `null` (`"Unavailable"`), never guessed numbers.
