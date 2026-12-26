/**
 * ISOLATED SYNTHETIC ERP TEST FIXTURES (Phase 1F).
 * Strictly labeled `isSyntheticFixture: true` — zero real suppliers,
 * zero real financial records, zero Zeshaan Excel data.
 */

export const SYNTHETIC_LOCATIONS = [
  {
    id: "loc-showroom-main",
    name: "Synthetic Main Showroom",
    type: "Main Showroom",
    address: "Placeholder Showroom Address (Draft)",
    contact: "Placeholder Phone",
    status: "Active",
    isSyntheticFixture: true,
  },
  {
    id: "loc-warehouse-a",
    name: "Synthetic Warehouse A",
    type: "Warehouse",
    address: "Placeholder Warehouse Address (Draft)",
    contact: "Placeholder Phone",
    status: "Active",
    isSyntheticFixture: true,
  },
];

export const SYNTHETIC_STOCK_MOVEMENTS = [
  {
    id: "MOV-FIX-001",
    sku: "NE-MOB-X1P",
    type: "opening",
    quantity: 12,
    locationId: "loc-showroom-main",
    sourceRef: "OPEN-2026-01",
    actor: "Synthetic Fixture",
    at: "2026-12-01T10:00:00.000Z",
    note: "Opening balance fixture",
  },
  {
    id: "MOV-FIX-002",
    sku: "NE-LAP-AB16",
    type: "opening",
    quantity: 4,
    locationId: "loc-warehouse-a",
    sourceRef: "OPEN-2026-02",
    actor: "Synthetic Fixture",
    at: "2026-12-01T10:05:00.000Z",
    note: "Opening balance fixture (low-stock alert test)",
  },
  {
    id: "MOV-FIX-003",
    sku: "NE-AUD-AE1",
    type: "opening",
    quantity: 18,
    locationId: "loc-showroom-main",
    sourceRef: "OPEN-2026-03",
    actor: "Synthetic Fixture",
    at: "2026-12-01T10:10:00.000Z",
    note: "Opening balance fixture",
  },
];

// Balanced synthetic double-entry journal fixtures (perpetual inventory model)
export const SYNTHETIC_JOURNALS = [
  {
    id: "JRN-FIX-001",
    date: "2026-12-01",
    reference: "CAP-001",
    description: "[Fixture] Initial capital contribution",
    posted: true,
    isSyntheticFixture: true,
    lines: [
      { accountCode: "1020", debitPaise: 50000000, creditPaise: 0 }, // Bank ₹5,00,000
      { accountCode: "3000", debitPaise: 0, creditPaise: 50000000 }, // Capital ₹5,00,000
    ],
  },
  {
    id: "JRN-FIX-002",
    date: "2026-12-05",
    reference: "PO-FIX-001",
    description: "[Fixture] Inventory purchase (Asset, NOT immediate COGS)",
    posted: true,
    isSyntheticFixture: true,
    lines: [
      { accountCode: "1200", debitPaise: 10000000, creditPaise: 0 }, // Inventory ₹1,00,000
      { accountCode: "2100", debitPaise: 0, creditPaise: 10000000 }, // Accounts Payable ₹1,00,000
    ],
  },
  {
    id: "JRN-FIX-003",
    date: "2026-12-10",
    reference: "SALE-FIX-001",
    description: "[Fixture] Cash sale separating GST Payable from Revenue",
    posted: true,
    isSyntheticFixture: true,
    lines: [
      { accountCode: "1020", debitPaise: 11800000, creditPaise: 0 }, // Bank ₹1,18,000
      { accountCode: "4000", debitPaise: 0, creditPaise: 10000000 }, // Sales Revenue ₹1,00,000
      { accountCode: "2200", debitPaise: 0, creditPaise: 1800000 }, // Tax Payable ₹18,000
    ],
  },
  {
    id: "JRN-FIX-004",
    date: "2026-12-10",
    reference: "COGS-FIX-001",
    description: "[Fixture] Perpetual COGS recognition for SALE-FIX-001",
    posted: true,
    isSyntheticFixture: true,
    lines: [
      { accountCode: "5000", debitPaise: 7000000, creditPaise: 0 }, // COGS ₹70,000
      { accountCode: "1200", debitPaise: 0, creditPaise: 7000000 }, // Inventory ₹70,000
    ],
  },
  {
    id: "JRN-FIX-005",
    date: "2026-12-12",
    reference: "EXP-FIX-001",
    description: "[Fixture] Operating electricity expense",
    posted: true,
    isSyntheticFixture: true,
    lines: [
      { accountCode: "6000", debitPaise: 500000, creditPaise: 0 }, // Operating Expenses ₹5,000
      { accountCode: "1020", debitPaise: 0, creditPaise: 500000 }, // Bank ₹5,000
    ],
  },
];

export const SYNTHETIC_HSN_CODES = [
  { code: "8471", category: "Laptops / Desktops", rateNote: "Configure official GST rate before production" },
  { code: "8517", category: "Smartphones", rateNote: "Configure official GST rate before production" },
  { code: "8528", category: "Monitors / Smart TVs", rateNote: "Configure official GST rate before production" },
  { code: "8418", category: "Refrigerators / Freezers", rateNote: "Configure official GST rate before production" },
  { code: "8415", category: "Air Conditioners", rateNote: "Configure official GST rate before production" },
];
