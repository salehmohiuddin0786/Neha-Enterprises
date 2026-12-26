import test from "node:test";
import assert from "node:assert/strict";

import {
  calculatePricingMetrics,
  hasDuplicateVariantCombo,
} from "../lib/pricingEngine.js";
import {
  deriveStockBySku,
  postStockMovement,
  createBalancedTransfer,
} from "../lib/inventoryLedger.js";
import {
  validateJournalEntry,
  createReversalJournal,
  computeTrialBalance,
  computeProfitAndLoss,
  computeBalanceSheet,
} from "../lib/accountingEngine.js";
import {
  createAdminDemoSession,
  hasAdminPermission,
  hasSensitiveAccess,
  isAdminSessionExpired,
} from "../services/adminAuthService.js";
import {
  canPermanentlyDeleteProduct,
  createAuditLogEntry,
  mergeEffectiveCatalogue,
  validateBulkImportRows,
  validateProductRecord,
} from "../services/adminStoreService.js";
import { SYNTHETIC_JOURNALS, SYNTHETIC_STOCK_MOVEMENTS } from "../data/adminFixtures.js";
import { readVersionedStorage } from "../lib/storage.js";

test("Pricing distinguishes gross margin % from markup % and flags below-cost/invalid MRP", () => {
  const m = calculatePricingMetrics({ purchasePrice: 100, sellingPrice: 125, mrp: 150 });
  assert.equal(m.valid, true);
  assert.equal(m.grossProfitPaise, 2500);
  assert.equal(m.grossMarginPercent, 20); // 25/125
  assert.equal(m.markupPercent, 25); // 25/100

  const badMrp = calculatePricingMetrics({ purchasePrice: 100, sellingPrice: 200, mrp: 150 });
  assert.equal(badMrp.valid, false);

  const belowCost = calculatePricingMetrics({ purchasePrice: 100, sellingPrice: 80 });
  assert.equal(belowCost.isBelowCost, true);
  assert.equal(belowCost.requiresApproval, true);
});

test("Duplicate variant combination and SKU/slug detection", () => {
  assert.equal(
    hasDuplicateVariantCombo([{ attributes: { color: "Black", ram: "16GB" } }], { ram: "16GB", color: "black" }),
    true
  );
  const dupProd = validateProductRecord(
    { title: "Test", sku: "SKU-1", slug: "test-1" },
    [{ id: "p1", sku: "SKU-1", slug: "other" }]
  );
  assert.equal(dupProd.valid, false);
  assert.equal(canPermanentlyDeleteProduct("p1", ["p1"]), false);
});

test("Perpetual stock ledger prevents negative stock, duplicate receipts & balances transfers", () => {
  const base = [...SYNTHETIC_STOCK_MOVEMENTS];
  const dup = postStockMovement(base, {
    sku: "NE-MOB-X1P",
    type: "opening",
    quantity: 5,
    locationId: "loc-showroom-main",
    sourceRef: "OPEN-2026-01",
  });
  assert.equal(dup.ok, false);

  const oversell = postStockMovement(base, {
    sku: "NE-LAP-AB16",
    type: "sale",
    quantity: 10,
    locationId: "loc-warehouse-a",
  });
  assert.equal(oversell.ok, false);

  const transfer = createBalancedTransfer({
    movements: base,
    sku: "NE-MOB-X1P",
    fromLocationId: "loc-showroom-main",
    toLocationId: "loc-warehouse-a",
    quantity: 4,
    sourceRef: "TRF-01",
  });
  assert.equal(transfer.ok, true);
  const all = deriveStockBySku(transfer.movements);
  assert.equal(all["NE-MOB-X1P"].onHand, 12); // Total unchanged across locations
});

test("Double-entry accounting balances trial balance, P&L & balance sheet", () => {
  assert.equal(
    validateJournalEntry([
      { accountCode: "1010", debitPaise: 1000, creditPaise: 0 },
      { accountCode: "4000", debitPaise: 0, creditPaise: 900 },
    ]).valid,
    false
  );

  const tb = computeTrialBalance(SYNTHETIC_JOURNALS);
  assert.equal(tb.balanced, true);

  const pnl = computeProfitAndLoss(SYNTHETIC_JOURNALS);
  // Sales ₹1,00,000 (GST ₹18,000 excluded from revenue), COGS ₹70,000, OpEx ₹5,000 => Net ₹25,000
  assert.equal(pnl.netSalesPaise, 10000000);
  assert.equal(pnl.grossProfitPaise, 3000000);
  assert.equal(pnl.netProfitPaise, 2500000);

  const bs = computeBalanceSheet(SYNTHETIC_JOURNALS);
  assert.equal(bs.balanced, true);

  // Reversal zeros out entry cleanly
  const rev = createReversalJournal(SYNTHETIC_JOURNALS[4], "Test reversal");
  const pnlAfterRev = computeProfitAndLoss([...SYNTHETIC_JOURNALS, rev]);
  assert.equal(pnlAfterRev.operatingExpensesPaise, 0);
});

test("Admin RBAC, sensitive access, bulk import, audit log, storefront sync & corruption recovery", () => {
  const s = createAdminDemoSession("adm-owner-01", 1000);
  assert.equal(isAdminSessionExpired(s, 2000), false);
  assert.equal(isAdminSessionExpired(s, s.expiresAtMs + 1), true);

  assert.equal(hasAdminPermission("super-admin", "finance", "manageSettings"), true);
  assert.equal(hasAdminPermission("sales", "finance", "view"), false);
  assert.equal(hasSensitiveAccess("accountant", "canViewCostAndMargins"), true);
  assert.equal(hasSensitiveAccess("sales", "canViewCostAndMargins"), false);

  const imp = validateBulkImportRows(
    [
      { title: "Good SKU", sku: "GOOD-1", barcode: "111", price: 100 },
      { title: "Dup SKU", sku: "GOOD-1", barcode: "222", price: 200 },
    ],
    []
  );
  assert.equal(imp.ok, false);
  assert.equal(imp.errorCount, 1);

  const merged = mergeEffectiveCatalogue(
    [{ id: "1", title: "A", price: 100, status: "Active" }, { id: "2", title: "B", price: 200, status: "Active" }],
    { patches: { "1": { price: 150 }, "2": { status: "Archived" } } }
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].price, 150);

  const audit = createAuditLogEntry({ action: "PRICE_UPDATE", entity: "SKU-1", previousValue: 100, newValue: 150 });
  assert.ok(audit.id.startsWith("AUD-"));

  const bad = { getItem: () => "{corrupted", setItem: () => {}, removeItem: () => {} };
  assert.deepEqual(readVersionedStorage("x", { fallback: [], storage: bad }), []);
});
