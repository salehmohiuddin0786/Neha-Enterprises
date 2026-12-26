/**
 * Pure Account-Scoped Domain Helpers & Backend-Ready Service Contracts.
 *
 * Strictly prevents cross-account leakage of private demonstration records.
 */

import {
  ALLOWED_REFUND_TRANSITIONS,
  DEFAULT_CUSTOMER_PREFERENCES,
} from "../lib/accountConstants.js";
import { ORDER_STATUSES } from "../lib/orderWorkflow.js";

export function getAccountStorageKey(accountId, slice) {
  const safeId = String(accountId || "guest")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
  return `neha_v3_acct_${safeId}_${slice}`;
}

export function createDefaultPreferences() {
  return { ...DEFAULT_CUSTOMER_PREFERENCES };
}

export function canTransitionRefundStatus(fromStatus, toStatus) {
  const allowed = ALLOWED_REFUND_TRANSITIONS[fromStatus];
  if (!Array.isArray(allowed)) return false;
  return allowed.includes(toStatus);
}

export function filterOrdersForAccount(
  orders = [],
  { accountId = null, tab = "all", searchRef = "", dateFilter = "all" } = {}
) {
  const q = String(searchRef || "").trim().toLowerCase();
  const now = Date.now();
  return (Array.isArray(orders) ? orders : []).filter((order) => {
    if (!order) return false;
    // Strict account ownership guard (prepared for backend authorization)
    if (accountId && order.ownerAccountId && order.ownerAccountId !== accountId) {
      return false;
    }

    if (tab === "active") {
      if (["delivered", "cancelled", "returned", "refunded"].includes(order.status)) {
        return false;
      }
    } else if (tab === "delivered") {
      if (order.status !== "delivered") return false;
    } else if (tab === "cancelled") {
      if (order.status !== "cancelled") return false;
    } else if (tab === "returned") {
      if (!["return-requested", "returned", "refund-initiated", "refunded"].includes(order.status)) {
        return false;
      }
    } else if (tab !== "all" && ORDER_STATUSES.includes(tab)) {
      if (order.status !== tab) return false;
    }

    if (q && !String(order.reference || "").toLowerCase().includes(q)) {
      return false;
    }

    if (dateFilter === "7d" && order.createdAt) {
      if (now - new Date(order.createdAt).getTime() > 7 * 86400000) return false;
    } else if (dateFilter === "30d" && order.createdAt) {
      if (now - new Date(order.createdAt).getTime() > 30 * 86400000) return false;
    }

    return true;
  });
}

/**
 * Revalidates a previously ordered item against the CURRENT live catalogue.
 * Historical order prices NEVER automatically become current purchase prices.
 */
export function revalidateBuyAgainItem(orderItem, catalogueProducts = []) {
  if (!orderItem) return { available: false, reason: "Order item missing." };
  if (orderItem.isBuildBundle) {
    return {
      available: false,
      reason: "Custom PC builds must be re-validated in the PC Builder before re-ordering.",
    };
  }
  const match = catalogueProducts.find(
    (p) => p.id === orderItem.productId || p.slug === orderItem.slug
  );
  if (!match) {
    return {
      available: false,
      reason: "This item is no longer listed in the current catalogue.",
    };
  }

  let currentPrice = match.price;
  let variantChanged = false;
  let selectedVariantLabel = orderItem.variantLabel || null;

  if (orderItem.variantLabel && Array.isArray(match.variants) && match.variants.length > 0) {
    const vMatch = match.variants.find((v) => v.label === orderItem.variantLabel);
    if (vMatch) {
      currentPrice = vMatch.price;
    } else {
      variantChanged = true;
      currentPrice = match.variants[0].price;
      selectedVariantLabel = match.variants[0].label;
    }
  }

  const priceChanged = Number(currentPrice) !== Number(orderItem.price);

  return {
    available: true,
    product: match,
    currentPrice,
    historicalPrice: orderItem.price,
    priceChanged,
    variantChanged,
    selectedVariantLabel,
    quantity: Math.max(1, Number(orderItem.quantity) || 1),
  };
}

export function validateSupportTicketInput(ticket = {}) {
  const errors = {};
  if (!String(ticket.category || "").trim()) errors.category = "Select a support category.";
  if (String(ticket.subject || "").trim().length < 4) {
    errors.subject = "Enter a brief subject (at least 4 characters).";
  }
  if (String(ticket.description || "").trim().length < 10) {
    errors.description = "Describe your question or issue (at least 10 characters).";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function applyDefaultAddress(addresses = [], targetId, field = "isDefaultDelivery") {
  return addresses.map((a) => ({
    ...a,
    [field]: a.id === targetId,
  }));
}

export function countUnreadNotifications(notifications = []) {
  return (Array.isArray(notifications) ? notifications : []).filter((n) => !n.read).length;
}
