import test from "node:test";
import assert from "node:assert/strict";

import { toPaise, fromPaise, percentOfPaise, formatPaiseINR } from "../lib/money.js";
import { evaluateCoupon } from "../lib/promotionEngine.js";
import { PROMOTION_TEST_FIXTURES } from "../data/promotionFixtures.js";
import { calculateOrderBreakdown } from "../lib/orderCalculationEngine.js";
import {
  getSelectedCartItems,
  upsertCartItem,
  buildCartItemKey,
  calculateCartSummary,
} from "../lib/cartMath.js";
import {
  validateCustomerStep,
  validateAddressObject,
  validateReviewStep,
} from "../lib/checkoutValidation.js";
import {
  DEMO_ORDER_PREFIX,
  canTransitionOrderStatus,
  generateDemoOrderReference,
  buildDemoOrderSnapshot,
  evaluateCancellationEligibility,
  evaluateReturnEligibility,
} from "../lib/orderWorkflow.js";
import { readVersionedStorage } from "../lib/storage.js";
import { evaluatePcCompatibility, COMPATIBILITY_STATUS } from "../lib/pcCompatibilityEngine.js";
import { PC_TEST_FIXTURES } from "../data/pcCompatibilityFixtures.js";

test("Integer paise arithmetic prevents floating-point drift", () => {
  assert.equal(toPaise(19.99), 1999);
  assert.equal(toPaise(0.1) + toPaise(0.2), 30);
  assert.equal(fromPaise(30), 0.3);
  assert.equal(percentOfPaise(toPaise(10000), 10), 100000);
  assert.equal(formatPaiseINR(null), "Pending confirmation");
});

test("Cart selection, variant isolation, fixture block & build deduplication", () => {
  let cart = upsertCartItem([], { id: "p1", variantLabel: "A", price: 1000, selected: true }, 1);
  cart = upsertCartItem(cart, { id: "p1", variantLabel: "B", price: 1500, selected: false }, 2);
  assert.equal(cart.length, 2);
  assert.notEqual(buildCartItemKey("p1", "A"), buildCartItemKey("p1", "B"));

  const selected = getSelectedCartItems(cart);
  assert.equal(selected.length, 1);
  assert.equal(calculateCartSummary(selected).subtotal, 1000);

  // Fixture items must never enter commercial cart
  const blocked = upsertCartItem(cart, { id: "fix", price: 500, isTestFixture: true }, 1);
  assert.equal(blocked.length, 2);

  // Duplicate identical PC build blocked
  const withBuild = upsertCartItem(cart, { id: "build-1", price: 50000, isBuildBundle: true }, 1);
  const withDupBuild = upsertCartItem(withBuild, { id: "build-1", price: 50000, isBuildBundle: true }, 1);
  assert.equal(withDupBuild.length, 3);
});

test("Promotion engine handles cap, category scope, expiry, clamping & duplicates", () => {
  const mobile = [{ productId: "m1", categorySlug: "mobiles", price: 30000, quantity: 1 }];
  const tv = [{ productId: "t1", categorySlug: "tvs-and-audio", price: 40000, quantity: 1 }];

  // 10% of 30k = 3000, capped at 2000
  const r1 = evaluateCoupon({ coupon: PROMOTION_TEST_FIXTURES.PCT10_CAP2000, items: mobile, now: new Date("2026-06-01") });
  assert.equal(r1.valid, true);
  assert.equal(r1.discountPaise, toPaise(2000));

  // Duplicate code rejected
  const dup = evaluateCoupon({ coupon: PROMOTION_TEST_FIXTURES.PCT10_CAP2000, items: mobile, appliedCodes: ["TESTPCT10"], now: new Date("2026-06-01") });
  assert.equal(dup.valid, false);

  // Category mismatch rejected
  const catMiss = evaluateCoupon({ coupon: PROMOTION_TEST_FIXTURES.FIXED5000_MOBILES, items: tv });
  assert.equal(catMiss.valid, false);

  // Expired rejected
  const exp = evaluateCoupon({ coupon: PROMOTION_TEST_FIXTURES.EXPIRED, items: mobile, now: new Date("2026-06-01") });
  assert.equal(exp.valid, false);

  // Over-subtotal clamped (never negative total)
  const clamped = evaluateCoupon({ coupon: PROMOTION_TEST_FIXTURES.OVER_SUBTOTAL, items: mobile });
  assert.equal(clamped.discountPaise, toPaise(30000));

  // Free delivery flag
  const free = evaluateCoupon({ coupon: PROMOTION_TEST_FIXTURES.FREE_DELIVERY, items: mobile });
  assert.equal(free.freeDelivery, true);
});

test("Order calculation engine: tax-inclusive, tax-exclusive & pending charges", () => {
  const items = [
    { id: "a", price: 1000, mrp: 1200, quantity: 2 },
    { id: "b", price: 50000, quantity: 1, isBuildBundle: true },
  ];

  // Unconfigured charges reported as pending (never silent ₹0)
  const pending = calculateOrderBreakdown({ items });
  assert.equal(pending.productSubtotalPaise, toPaise(2000));
  assert.equal(pending.buildTotalPaise, toPaise(50000));
  assert.equal(pending.productDiscountPaise, toPaise(400));
  assert.equal(pending.hasPendingCharges, true);
  assert.equal(pending.taxPaise, null);

  // Tax-inclusive must NOT double tax
  const incl = calculateOrderBreakdown({
    items: [{ id: "x", price: 1180, quantity: 1 }],
    deliveryChargePaise: 0,
    installationChargePaise: 0,
    taxConfig: { mode: "inclusive", ratePercent: 18 },
  });
  assert.equal(incl.grandTotalPaise, toPaise(1180));
  assert.equal(incl.taxableBasePaise, toPaise(1000));
  assert.equal(incl.taxPaise, toPaise(180));
  assert.equal(incl.hasPendingCharges, false);

  // Tax-exclusive adds tax once
  const excl = calculateOrderBreakdown({
    items: [{ id: "x", price: 1000, quantity: 1 }],
    deliveryChargePaise: 0,
    installationChargePaise: 0,
    taxConfig: { mode: "exclusive", ratePercent: 18 },
  });
  assert.equal(excl.grandTotalPaise, toPaise(1180));
});

test("Checkout validators enforce Indian mobile, email, PIN & review gates", () => {
  assert.equal(validateCustomerStep({ fullName: "Test", mobile: "9876543210", email: "a@b.co" }).valid, true);
  assert.equal(validateCustomerStep({ fullName: "Test", mobile: "1234567890", email: "a@b.co" }).valid, false);
  assert.equal(
    validateAddressObject({
      fullName: "Test",
      mobile: "9876543210",
      houseNo: "12A",
      street: "MG Road",
      pincode: "400001",
      city: "Mumbai",
      state: "MH",
    }).valid,
    true
  );
  assert.equal(validateReviewStep({ termsAccepted: false, items: [{}] }).valid, false);
  assert.equal(validateReviewStep({ termsAccepted: true, items: [{}], hasIncompatibleBuild: true }).valid, false);
});

test("Demo order references, status transitions & cancel/return eligibility", () => {
  const refs = new Set();
  for (let i = 0; i < 50; i += 1) {
    refs.add(generateDemoOrderReference(Array.from(refs)));
  }
  assert.equal(refs.size, 50);
  const sampleRef = Array.from(refs)[0];
  assert.ok(sampleRef.startsWith(DEMO_ORDER_PREFIX));

  assert.equal(canTransitionOrderStatus("placed", "confirmed"), true);
  assert.equal(canTransitionOrderStatus("placed", "delivered"), false);
  assert.equal(canTransitionOrderStatus("delivered", "return-requested"), true);
  assert.equal(canTransitionOrderStatus("refunded", "shipped"), false);

  const placedOrder = buildDemoOrderSnapshot({ reference: sampleRef, items: [{ id: "1", price: 100, quantity: 1 }] });
  assert.equal(evaluateCancellationEligibility(placedOrder).eligible, true);
  assert.equal(evaluateReturnEligibility(placedOrder).eligible, false);

  const deliveredOrder = { ...placedOrder, status: "delivered" };
  assert.equal(evaluateCancellationEligibility(deliveredOrder).eligible, false);
  assert.equal(evaluateReturnEligibility(deliveredOrder).eligible, true);
});

test("Incompatible PC fixture build blocks checkout & corrupted storage recovers safely", () => {
  const res = evaluatePcCompatibility({
    cpu: PC_TEST_FIXTURES.cpu[0],
    motherboard: PC_TEST_FIXTURES.motherboard[2],
  });
  assert.equal(res.overallStatus, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(res.canAddToCart, false);

  const badStorage = { getItem: () => "{corrupted", setItem: () => {}, removeItem: () => {} };
  assert.deepEqual(readVersionedStorage("k", { fallback: [], storage: badStorage }), []);
});
