import test from "node:test";
import assert from "node:assert/strict";

import { toCsvString, mergeEffectiveCatalogue, validateProductRecord } from "../services/adminStoreService.js";
import { calculatePricingMetrics } from "../lib/pricingEngine.js";
import { deriveStockBySku, postStockMovement, createBalancedTransfer } from "../lib/inventoryLedger.js";
import {
  validateJournalEntry,
  computeTrialBalance,
  computeProfitAndLoss,
  computeBalanceSheet,
  createReversalJournal,
} from "../lib/accountingEngine.js";
import { hasAdminPermission, hasSensitiveAccess } from "../services/adminAuthService.js";
import { ALL_PRODUCTS } from "../data/products.js";
import { CATEGORIES, TOTAL_SUBCATEGORIES } from "../data/categories.js";

test("CSV export neutralizes spreadsheet formula injection (CWE-1236)", () => {
  const csv = toCsvString(["name", "note"], [
    { name: "=CMD|' /C calc'!A0", note: "+1+1" },
    { name: "@SUM(1,2)", note: "-100" },
    { name: "Safe Item", note: "Normal" },
  ]);
  assert.ok(csv.includes("'=CMD"));
  assert.ok(csv.includes("'+1+1"));
  assert.ok(csv.includes("'@SUM(1,2)"));
  assert.ok(csv.includes("'-100"));
  assert.ok(csv.includes("Safe Item,Normal"));
});

test("Catalogue integrity: 9 categories, 50 subcategories, 16 unique products, zero TV-sofa reuse", () => {
  assert.equal(CATEGORIES.length, 9);
  assert.equal(TOTAL_SUBCATEGORIES, 50);
  assert.equal(ALL_PRODUCTS.length, 16);
  const slugs = new Set(ALL_PRODUCTS.map((p) => p.slug));
  assert.equal(slugs.size, 16);

  const sofa = ALL_PRODUCTS.find((p) => p.slug === "modular-fabric-sofa-3-2");
  const dining = ALL_PRODUCTS.find((p) => p.slug === "solid-oak-6-seater-dining-set");
  assert.equal(sofa.image, "/images/products/image-unavailable.svg");
  assert.equal(dining.image, "/images/products/image-unavailable.svg");
});

test("Full purchase -> reserve -> sale -> return -> damage -> transfer perpetual stock reconciliation", () => {
  let movs = [];
  let r = postStockMovement(movs, { sku: "SKU-E2E", type: "opening", quantity: 10, locationId: "L1", sourceRef: "OP-1" });
  assert.equal(r.ok, true); movs = r.movements;

  r = postStockMovement(movs, { sku: "SKU-E2E", type: "purchase_receipt", quantity: 5, locationId: "L1", sourceRef: "GRN-1" });
  assert.equal(r.ok, true); movs = r.movements;

  // Duplicate GRN must fail
  assert.equal(postStockMovement(movs, { sku: "SKU-E2E", type: "purchase_receipt", quantity: 5, locationId: "L1", sourceRef: "GRN-1" }).ok, false);

  r = postStockMovement(movs, { sku: "SKU-E2E", type: "reserve", quantity: 3, locationId: "L1", sourceRef: "RES-1" });
  assert.equal(r.ok, true); movs = r.movements;
  assert.equal(deriveStockBySku(movs, "L1")["SKU-E2E"].available, 12);

  r = postStockMovement(movs, { sku: "SKU-E2E", type: "release_reserve", quantity: 3, locationId: "L1", sourceRef: "REL-1" });
  assert.equal(r.ok, true); movs = r.movements;

  r = postStockMovement(movs, { sku: "SKU-E2E", type: "sale", quantity: 4, locationId: "L1", sourceRef: "SL-1" });
  assert.equal(r.ok, true); movs = r.movements;

  r = postStockMovement(movs, { sku: "SKU-E2E", type: "return_restock", quantity: 1, locationId: "L1", sourceRef: "RET-1" });
  assert.equal(r.ok, true); movs = r.movements;

  r = postStockMovement(movs, { sku: "SKU-E2E", type: "damage", quantity: 2, locationId: "L1", sourceRef: "DMG-1" });
  assert.equal(r.ok, true); movs = r.movements;

  // 10 + 5 - 4 + 1 - 2 = 10 on hand
  assert.equal(deriveStockBySku(movs, "L1")["SKU-E2E"].onHand, 10);

  r = createBalancedTransfer({ movements: movs, sku: "SKU-E2E", fromLocationId: "L1", toLocationId: "L2", quantity: 4, sourceRef: "TR-1" });
  assert.equal(r.ok, true); movs = r.movements;
  assert.equal(deriveStockBySku(movs, "L1")["SKU-E2E"].onHand, 6);
  assert.equal(deriveStockBySku(movs, "L2")["SKU-E2E"].onHand, 4);
  assert.equal(deriveStockBySku(movs)["SKU-E2E"].onHand, 10);
});

test("Complex double-entry accounting scenario: credit purchase, payment, return, GST & inventory reconciliation", () => {
  const journals = [
    // Capital ₹10,00,000
    { id: "J1", posted: true, lines: [{ accountCode: "1020", debitPaise: 100000000, creditPaise: 0 }, { accountCode: "3000", debitPaise: 0, creditPaise: 100000000 }] },
    // Credit purchase ₹2,00,000
    { id: "J2", posted: true, lines: [{ accountCode: "1200", debitPaise: 20000000, creditPaise: 0 }, { accountCode: "2100", debitPaise: 0, creditPaise: 20000000 }] },
    // Supplier payment ₹1,20,000
    { id: "J3", posted: true, lines: [{ accountCode: "2100", debitPaise: 12000000, creditPaise: 0 }, { accountCode: "1020", debitPaise: 0, creditPaise: 12000000 }] },
    // Credit sale ₹1,50,000 + ₹27,000 GST (18% configured for fixture)
    { id: "J4", posted: true, lines: [{ accountCode: "1300", debitPaise: 17700000, creditPaise: 0 }, { accountCode: "4000", debitPaise: 0, creditPaise: 15000000 }, { accountCode: "2200", debitPaise: 0, creditPaise: 2700000 }] },
    // Perpetual COGS ₹1,00,000
    { id: "J5", posted: true, lines: [{ accountCode: "5000", debitPaise: 10000000, creditPaise: 0 }, { accountCode: "1200", debitPaise: 0, creditPaise: 10000000 }] },
    // Customer payment ₹77,000
    { id: "J6", posted: true, lines: [{ accountCode: "1020", debitPaise: 7700000, creditPaise: 0 }, { accountCode: "1300", debitPaise: 0, creditPaise: 7700000 }] },
    // Sales return ₹10,000 + tax reversal ₹1,800
    { id: "J7", posted: true, lines: [{ accountCode: "4100", debitPaise: 1000000, creditPaise: 0 }, { accountCode: "2200", debitPaise: 180000, creditPaise: 0 }, { accountCode: "1300", debitPaise: 0, creditPaise: 1180000 }] },
  ];

  for (const j of journals) assert.equal(validateJournalEntry(j.lines).valid, true);
  assert.equal(computeTrialBalance(journals).balanced, true);
  assert.equal(computeBalanceSheet(journals).balanced, true);
  const pnl = computeProfitAndLoss(journals);
  assert.equal(pnl.netSalesPaise, 14000000); // 1,50,000 - 10,000
  assert.equal(pnl.grossProfitPaise, 4000000); // 1,40,000 - 1,00,000

  const rev = createReversalJournal(journals[6], "Undo return");
  assert.equal(computeProfitAndLoss([...journals, rev]).netSalesPaise, 15000000);
});

test("RBAC matrix enforces sensitive restrictions across all 9 roles", () => {
  const roles = ["super-admin", "admin", "sales", "inventory", "orders", "accountant", "marketing", "tech", "support"];
  for (const r of roles) {
    assert.equal(hasAdminPermission(r, "dashboard", "view"), true);
  }
  assert.equal(hasSensitiveAccess("marketing", "canViewCostAndMargins"), false);
  assert.equal(hasSensitiveAccess("support", "canApproveRefunds"), false);
  assert.equal(hasSensitiveAccess("admin", "canManageRoles"), false);
  assert.equal(hasSensitiveAccess("super-admin", "canManageRoles"), true);
});

test("Pricing boundary values & admin storefront archive lifecycle", () => {
  assert.equal(calculatePricingMetrics({ purchasePrice: -10, sellingPrice: 50 }).valid, false);
  assert.equal(calculatePricingMetrics({ purchasePrice: 0, sellingPrice: 100 }).markupPercent, 0);
  assert.equal(validateProductRecord({ title: "", sku: "", slug: "" }, []).valid, false);
  const effective = mergeEffectiveCatalogue(
    [{ id: "p1", sku: "S1", price: 500, status: "Active" }],
    { created: [{ id: "p2", sku: "S2", price: 900, status: "Active" }], patches: { p1: { status: "Archived" } } }
  );
  assert.equal(effective.length, 1);
  assert.equal(effective[0].id, "p2");
});
