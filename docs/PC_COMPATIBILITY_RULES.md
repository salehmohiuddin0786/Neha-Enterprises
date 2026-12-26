# Neha Enterprises — PC Compatibility Rules Reference

Implemented in pure JavaScript in [lib/pcCompatibilityEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/pcCompatibilityEngine.js).

## Status Taxonomy

- `compatible` — Verified compatible from present specifications.
- `warning` — Usable with caveat (BIOS update, tight clearance, adapter cables, or below manufacturer PSU recommendation).
- `incompatible` — Confirmed conflict between present specifications.
- `unavailable` — Essential specification missing; **never** assumed compatible.

## All 16 Implemented Rules

| # | Rule ID | Check Performed | Missing-Spec Handling |
|---|---|---|---|
| 1 | `cpu-mobo-socket` | CPU socket equals motherboard socket | `unavailable` |
| 2 | `chipset-cpu-gen` | Motherboard chipset lists CPU generation | `unavailable` |
| 3 | `bios-version` | Shipped BIOS ≥ CPU minimum BIOS | `warning` if CPU min BIOS present & mobo shipped BIOS missing |
| 4 | `ram-generation` | DDR4 vs DDR5 exact match | `unavailable` |
| 5 | `ram-capacity-slots` | Module count ≤ DIMM slots & GB ≤ max supported | `unavailable` |
| 6 | `mobo-cabinet-ff` | Cabinet supports motherboard form factor | `unavailable` |
| 7 | `gpu-length` | GPU length ≤ cabinet max GPU length (`<15mm` warns) | `unavailable` |
| 8 | `gpu-thickness` | GPU slot thickness ≤ cabinet expansion slots | `unavailable` |
| 9 | `psu-capacity` | PSU wattage vs estimated load, manufacturer floor & 15% headroom warning | `unavailable` |
| 10 | `psu-connectors-gpu` | Native 12VHPWR / PCIe 8-pin adapter or required 8-pin count | `unavailable` |
| 11 | `psu-connectors-cpu` | PSU EPS 8-pin count ≥ motherboard EPS requirement | Checked when specs exist |
| 12 | `cooler-socket` | Cooler mounting list includes CPU socket | `unavailable` |
| 13 | `cooler-height` | Air cooler height ≤ cabinet clearance | `unavailable` |
| 14 | `radiator-size` | AIO radiator size supported by cabinet | `unavailable` |
| 15 | `storage-connectors` | Total M.2 / SATA drives ≤ motherboard slots/ports | `unavailable` |
| 16 | `display-output` | If no dedicated GPU, checks CPU integrated graphics | `unavailable` |
