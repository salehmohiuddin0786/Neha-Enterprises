/**
 * ISOLATED PROMOTION TEST FIXTURES — NOT LIVE / NOT ADVERTISED TO CUSTOMERS.
 * Used exclusively by automated unit tests (`tests/phase1d.test.mjs`).
 */

export const PROMOTION_TEST_FIXTURES = {
  PCT10_CAP2000: {
    isTestFixture: true,
    code: "TESTPCT10",
    type: "percentage",
    value: 10,
    maxDiscount: 2000,
    minPurchase: 10000,
    startsAt: "2026-01-01T00:00:00Z",
    expiresAt: "2027-12-31T23:59:59Z",
    maxUses: 5,
    label: "[Fixture] 10% off up to ₹2,000",
  },
  FIXED5000_MOBILES: {
    isTestFixture: true,
    code: "TESTMOB5K",
    type: "fixed",
    value: 5000,
    categorySlugs: ["mobiles"],
    minPurchase: 20000,
    label: "[Fixture] ₹5,000 off Mobiles",
  },
  EXPIRED: {
    isTestFixture: true,
    code: "TESTEXP",
    type: "fixed",
    value: 1000,
    expiresAt: "2025-01-01T00:00:00Z",
    label: "[Fixture] Expired coupon",
  },
  OVER_SUBTOTAL: {
    isTestFixture: true,
    code: "TESTBIG",
    type: "fixed",
    value: 9999999,
    label: "[Fixture] Clamping check",
  },
  FREE_DELIVERY: {
    isTestFixture: true,
    code: "TESTFREESHIP",
    type: "free_delivery",
    minPurchase: 5000,
    label: "[Fixture] Free delivery flag",
  },
};
