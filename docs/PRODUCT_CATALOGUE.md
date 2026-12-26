# Neha Enterprises — Product Catalogue (Phase 1A Demo Data)

> **Important:** Per the revised Phase 1A scope, no external Excel price list is required or imported. All products, model codes, specifications, and INR prices below are **demo/sample data extracted directly from `Neha_Stitch_V3.txt`** and are marked clearly as sample figures (`*`, `isSample: true`) in both data and UI.

## Summary

- **Trending / Homepage Showcase (`TRENDING_PRODUCTS`)**: 4 demo items
- **Shop All Appliance & Home Catalogue (`SHOP_CATALOGUE`)**: 12 demo items
- **Total Unique Demo Records (`ALL_PRODUCTS`)**: 16 items
- **Stock quantities**: Not invented; displays only the status labels provided in the Stitch export (`In Stock` or `Catalogue Entry · Enquire Stock`).
- **Source file**: [data/products.js](file:///g:/Usama/Usama/Neha%20enterpises/data/products.js)

## Homepage Trending Products

| ID | Brand | Title | Category | Sample Price |
|---|---|---|---|---|
| `nebula-x1-pro-5g` | NEBULA MOBILES | Nebula X1 Pro 5G | Mobiles | ₹79,990* (MRP ₹94,990*) |
| `apexbook-pro-16` | APEX COMPUTING | ApexBook Pro 16 | Laptops | ₹1,49,990* |
| `aether-studio-anc` | AETHER AUDIO | Aether Studio ANC | Accessories | ₹23,990* (MRP ₹29,990*) |
| `slatetab-pro-13` | SLATE SYSTEMS | SlateTab Pro 13" | Tablets | ₹74,990* |

## Shop All Demo Catalogue

| ID | Brand | Title | Category | Sample Price |
|---|---|---|---|---|
| 1 | Godrej | Frost-Free Double Door 265L | Refrigerators | ₹28,490* |
| 2 | Whirlpool | Intellifresh Convertible 308L | Refrigerators | ₹33,990* |
| 3 | LG | Front Load Steam Wash 7kg | Washing Machines | ₹31,990* |
| 4 | Voltas Beko | Semi-Automatic Twin Tub 8kg | Washing Machines | ₹14,490* |
| 5 | AIWA | 55-inch 4K UHD Google TV | Televisions | ₹42,990* |
| 6 | MI Croma | 43-inch Full HD Smart LED TV | Televisions | ₹24,990* |
| 7 | Sonivision | 32-inch HD Ready Smart TV | Televisions | ₹12,990* |
| 8 | Furniture | 3+2 Modular Fabric Sofa Set | Furniture | ₹34,500* |
| 9 | Furniture | Solid Oak 6-Seater Dining Set | Furniture | ₹38,900* |
| 10 | Voltas | 1.5 Ton 5-Star Inverter Split AC | Air Conditioners | ₹41,490* |
| 11 | Cellecor | 300L Hard-Top Chest Freezer | Cooling | ₹23,990* |
| 12 | Touchplus | Floor-Standing Hot & Cold Dispenser | Cooling | ₹10,490* |

## Image Assets

- **Extracted directly from embedded base64 inside `Neha_Stitch_V3.txt` (`public/images/stitch/`)**:
  - `stitch-01-874d5d72d38f.jpg` — Custom liquid-cooled gaming PC
  - `stitch-02-dfaa9f5d85d0.jpg` — Flagship smartphone
  - `stitch-03-24cc3a9dca55.jpg` — Hero 3D hardware ecosystem on lavender
  - `stitch-04-d3e3d928c6ba.jpg` — Modern kitchen with matte-black refrigerator
- **Locally generated replacements for authenticated `lh3.googleusercontent.com/aida/` URLs (`public/images/products/`)**:
  - `laptop.jpg`, `headphones.jpg`, `tablet.jpg`, `air-conditioner.jpg`, `smart-tv.jpg`, `washing-machine.jpg`, `gpu.jpg`, `chest-freezer.jpg`
  - *(Any remaining slots reuse the verified local assets above so zero broken external links occur.)*

## Ready for Future MySQL Integration

Swap the data source inside [services/catalogueService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/catalogueService.js) to query REST/Server Action endpoints backed by MySQL. Product shape uses stable `id`, `slug`, `brand`, `title`, `category`, `specs`, `price`, `modelRef`, `image`, `gallery`, `variants`, and `isSample`.
