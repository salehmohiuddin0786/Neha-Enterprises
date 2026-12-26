/**
 * Demo Order Engine & Configurable Status Workflow.
 *
 * STRICT RULES:
 * - Prefix every generated demo reference with `DEMO-NEHA-`.
 * - Never auto-advance demo orders to fictional shipping/delivery statuses.
 * - Never claim SMS/email/WhatsApp notifications were sent.
 * - Do not invent official return windows, cancellation fees, or refund timelines.
 */

export const DEMO_ORDER_PREFIX = "DEMO-NEHA-";

export const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "out-for-delivery",
  "delivered",
  "cancelled",
  "return-requested",
  "returned",
  "refund-initiated",
  "refunded",
];

export const ORDER_STATUS_LABELS = {
  placed: "Order placed",
  confirmed: "Order confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  "out-for-delivery": "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  "return-requested": "Return requested",
  returned: "Returned",
  "refund-initiated": "Refund initiated",
  refunded: "Refunded",
};

export const ALLOWED_STATUS_TRANSITIONS = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out-for-delivery"],
  "out-for-delivery": ["delivered"],
  delivered: ["return-requested"],
  cancelled: ["refund-initiated"],
  "return-requested": ["returned", "delivered"],
  returned: ["refund-initiated"],
  "refund-initiated": ["refunded"],
  refunded: [],
};

export const RETURN_CANCEL_REASONS = [
  "Ordered by mistake",
  "Need a different model or variant",
  "Delivery timeline enquiry",
  "Duplicate demo configuration",
  "Item damaged / issue (preview)",
  "Other",
];

export function canTransitionOrderStatus(fromStatus, toStatus) {
  const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus];
  if (!Array.isArray(allowed)) return false;
  return allowed.includes(toStatus);
}

export function generateDemoOrderReference(existingRefs = []) {
  const used = new Set(existingRefs);
  let ref = "";
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    const rand = Math.random().toString(36).toUpperCase().slice(2, 6);
    ref = `${DEMO_ORDER_PREFIX}${stamp}-${rand}`;
    if (!used.has(ref)) return ref;
  }
  return `${DEMO_ORDER_PREFIX}${Date.now()}`;
}

export function buildDemoOrderSnapshot({
  reference,
  items = [],
  pricing = {},
  deliveryMethod = null,
  installationOption = "not-required",
  paymentMethod = null,
  addressSummary = null,
  isBuyNow = false,
  idempotencyKey = null,
} = {}) {
  const now = new Date().toISOString();
  return {
    reference,
    idempotencyKey,
    isDemoOrder: true,
    isBuyNow: Boolean(isBuyNow),
    status: "placed",
    statusHistory: [
      {
        status: "placed",
        label: ORDER_STATUS_LABELS.placed,
        at: now,
        note: "Demo order recorded locally — no payment collected, no commercial order created.",
      },
    ],
    createdAt: now,
    items: items.map((it) => ({
      cartKey: it.cartKey || it.id,
      productId: it.productId || it.id,
      slug: it.slug || it.productId || it.id,
      name: it.name,
      variantLabel: it.variantLabel || null,
      condition: it.condition || null,
      quantity: Number(it.quantity) || 1,
      price: Number(it.price) || 0,
      priceLabel: it.priceLabel || null,
      image: it.image || null,
      isBuildBundle: Boolean(it.isBuildBundle),
      buildMeta: it.buildMeta || null,
    })),
    pricing,
    deliveryMethod,
    installationOption,
    paymentMethod,
    // Deliberately non-sensitive summary only (no real PII persisted by default)
    addressSummary: addressSummary
      ? {
          city: addressSummary.city || "",
          state: addressSummary.state || "",
          pincode: addressSummary.pincode || "",
          addressType: addressSummary.addressType || "Home",
        }
      : null,
    requests: [],
  };
}

export function evaluateCancellationEligibility(order) {
  if (!order) return { eligible: false, reason: "Order not found." };
  if (canTransitionOrderStatus(order.status, "cancelled")) {
    return {
      eligible: true,
      note: "Demo preview only — official cancellation windows & fees require owner approval.",
    };
  }
  return {
    eligible: false,
    reason: `Status "${ORDER_STATUS_LABELS[order.status] || order.status}" cannot be cancelled directly.`,
  };
}

export function evaluateReturnEligibility(order) {
  if (!order) return { eligible: false, reason: "Order not found." };
  if (canTransitionOrderStatus(order.status, "return-requested")) {
    return {
      eligible: true,
      note: "Demo preview only — official return windows & refund timelines require owner approval.",
    };
  }
  return {
    eligible: false,
    reason: `Returns apply only after delivery (current status: "${ORDER_STATUS_LABELS[order.status] || order.status}").`,
  };
}
