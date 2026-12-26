import test from "node:test";
import assert from "node:assert/strict";

import {
  sanitizeNextPath,
  checkPasswordStrength,
  validateRegistrationInput,
  createDemoSession,
  isDemoSessionExpired,
  verifyOtpFixture,
} from "../services/accountAuthService.js";
import {
  getAccountStorageKey,
  createDefaultPreferences,
  canTransitionRefundStatus,
  filterOrdersForAccount,
  revalidateBuyAgainItem,
  validateSupportTicketInput,
  applyDefaultAddress,
  countUnreadNotifications,
} from "../services/accountDataService.js";
import { DEMO_OTP_FIXTURES } from "../lib/accountConstants.js";
import { readVersionedStorage } from "../lib/storage.js";

test("Open-redirect protection & session expiration", () => {
  assert.equal(sanitizeNextPath("/account/orders"), "/account/orders");
  assert.equal(sanitizeNextPath("https://evil.example"), "/account");
  assert.equal(sanitizeNextPath("//evil.example"), "/account");

  const now = 1000000;
  const session = createDemoSession("demo-acct-aarav", now);
  assert.equal(isDemoSessionExpired(session, now + 1000), false);
  assert.equal(isDemoSessionExpired(session, session.expiresAtMs + 1), true);
  assert.equal(isDemoSessionExpired(null), true);
});

test("Password strength & registration duplicate/confirmation checks", () => {
  assert.equal(checkPasswordStrength("123").meetsMinimum, false);
  assert.equal(checkPasswordStrength("StrongP@ss1").meetsMinimum, true);

  const dup = validateRegistrationInput(
    {
      fullName: "Test User",
      mobile: "9000000001",
      email: "aarav.demo@example.invalid",
      password: "Password1!",
      confirmPassword: "Password2!",
      termsAccepted: false,
    },
    ["aarav.demo@example.invalid"],
    ["9000000001"]
  );
  assert.equal(dup.valid, false);
  assert.ok(dup.errors.mobile);
  assert.ok(dup.errors.email);
  assert.ok(dup.errors.confirmPassword);
  assert.ok(dup.errors.termsAccepted);
});

test("OTP fixture verification handles valid, expired, invalid and max attempts", () => {
  assert.equal(verifyOtpFixture(DEMO_OTP_FIXTURES.validCode).status, "verified-fixture");
  assert.equal(verifyOtpFixture(DEMO_OTP_FIXTURES.expiredCode).status, "expired");
  assert.equal(verifyOtpFixture("999999").status, "invalid");
  assert.equal(verifyOtpFixture("123456", { attemptsUsed: 3 }).status, "locked");
});

test("Cross-account storage isolation & order filtering", () => {
  assert.notEqual(
    getAccountStorageKey("demo-acct-aarav", "addresses"),
    getAccountStorageKey("demo-acct-meera", "addresses")
  );
  const orders = [
    { reference: "DEMO-NEHA-1", ownerAccountId: "demo-acct-aarav", status: "placed", createdAt: new Date().toISOString() },
    { reference: "DEMO-NEHA-2", ownerAccountId: "demo-acct-meera", status: "delivered", createdAt: new Date().toISOString() },
  ];
  const aaravOrders = filterOrdersForAccount(orders, { accountId: "demo-acct-aarav", tab: "all" });
  assert.equal(aaravOrders.length, 1);
  assert.equal(aaravOrders[0].reference, "DEMO-NEHA-1");

  const meeraDelivered = filterOrdersForAccount(orders, { accountId: "demo-acct-meera", tab: "delivered" });
  assert.equal(meeraDelivered.length, 1);
});

test("Buy Again revalidates catalogue price & missing items", () => {
  const live = [
    {
      id: "p1",
      slug: "p1",
      price: 55000,
      variants: [{ label: "256GB", price: 55000 }],
    },
  ];
  const changed = revalidateBuyAgainItem({ productId: "p1", slug: "p1", price: 50000, variantLabel: "256GB", quantity: 2 }, live);
  assert.equal(changed.available, true);
  assert.equal(changed.priceChanged, true);
  assert.equal(changed.currentPrice, 55000);

  const missing = revalidateBuyAgainItem({ productId: "deleted", slug: "deleted", price: 1000 }, live);
  assert.equal(missing.available, false);
});

test("Preferences default opt-out, refund transitions, addresses, notifications & support validation", () => {
  const prefs = createDefaultPreferences();
  assert.equal(prefs.promotionalEmail, false);
  assert.equal(prefs.promotionalSms, false);
  assert.equal(prefs.promotionalWhatsapp, false);

  assert.equal(canTransitionRefundStatus("requested", "under-review"), true);
  assert.equal(canTransitionRefundStatus("completed", "requested"), false);

  const addrs = applyDefaultAddress([{ id: "a1", isDefaultDelivery: true }, { id: "a2", isDefaultDelivery: false }], "a2");
  assert.equal(addrs[0].isDefaultDelivery, false);
  assert.equal(addrs[1].isDefaultDelivery, true);

  assert.equal(countUnreadNotifications([{ read: false }, { read: true }, { read: false }]), 2);
  assert.equal(validateSupportTicketInput({ category: "Order issue", subject: "Hi", description: "Too short" }).valid, false);
  assert.equal(validateSupportTicketInput({ category: "Order issue", subject: "Help needed", description: "Need update on demo order reference." }).valid, true);

  const badStorage = { getItem: () => "{broken", setItem: () => {}, removeItem: () => {} };
  assert.deepEqual(readVersionedStorage("bad", { fallback: [], storage: badStorage }), []);
});
