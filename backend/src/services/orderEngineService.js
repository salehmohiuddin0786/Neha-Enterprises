const crypto = require("crypto");
const { newId } = require("../utils/crypto");

const ORDER_TRANSITIONS = {
  pending: ["awaiting_payment", "confirmed", "cancelled"],
  awaiting_payment: ["confirmed", "cancelled"],
  confirmed: ["processing", "packed", "ready_for_pickup", "cancelled"],
  processing: ["packed", "ready_for_pickup", "cancelled"],
  packed: ["ready_for_pickup", "shipped", "out_for_delivery", "delivered", "cancelled"],
  ready_for_pickup: ["delivered", "cancelled"],
  shipped: ["out_for_delivery", "delivered", "partially_returned", "returned"],
  out_for_delivery: ["delivered", "shipped", "partially_returned", "returned"],
  delivered: ["partially_returned", "returned"],
  partially_returned: ["returned"],
  returned: [],
  cancelled: [],
};

function canTransitionOrder(fromStatus, toStatus) {
  return Array.isArray(ORDER_TRANSITIONS[fromStatus]) && ORDER_TRANSITIONS[fromStatus].includes(toStatus);
}

function verifyWebhookHmac(rawBody, signatureHex, secret) {
  if (!rawBody || !signatureHex || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(signatureHex), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function emitAccountingEvent(transaction, { eventKey, eventType, entityType, entityId, payload }) {
  await transaction.sequelize.query(
    `INSERT IGNORE INTO accounting_event_outbox
     (id, event_key, event_type, entity_type, entity_id, payload_json, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(3), NOW(3))`,
    { replacements: [newId(), eventKey, eventType, entityType, String(entityId), JSON.stringify(payload || {})], transaction }
  );
}

async function queueNotification(transaction, { eventKey, userId = null, channel = "in_app", templateKey, title, payload = null }) {
  const deliveryStatus = channel === "in_app" ? "queued" : "disabled_provider";
  await transaction.sequelize.query(
    `INSERT IGNORE INTO notifications
     (id, event_key, user_id, channel, template_key, title, payload_json, delivery_status, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
    {
      replacements: [newId(), eventKey, userId, channel, templateKey, String(title).slice(0, 180), payload ? JSON.stringify(payload) : null, deliveryStatus],
      transaction,
    }
  );
}

function evaluateCoupon(offer, subtotalPaise) {
  if (!offer || offer.status !== "active") return { valid: false, discountPaise: 0, reason: "Coupon is inactive or not found." };
  const now = Date.now();
  if (offer.start_at && new Date(offer.start_at).getTime() > now) return { valid: false, discountPaise: 0, reason: "Coupon is not yet active." };
  if (offer.end_at && new Date(offer.end_at).getTime() < now) return { valid: false, discountPaise: 0, reason: "Coupon has expired." };
  if (offer.usage_limit !== null && Number(offer.used_count) >= Number(offer.usage_limit)) {
    return { valid: false, discountPaise: 0, reason: "Coupon usage limit reached." };
  }
  if (subtotalPaise < Number(offer.min_purchase_paise || 0)) {
    return { valid: false, discountPaise: 0, reason: "Minimum purchase amount not met." };
  }
  let disc = 0;
  if (offer.discount_type === "percentage") {
    disc = Math.round((subtotalPaise * Number(offer.value_int)) / 100);
    if (offer.max_discount_paise !== null) disc = Math.min(disc, Number(offer.max_discount_paise));
  } else if (offer.discount_type === "fixed") {
    disc = Number(offer.value_int);
  }
  disc = Math.max(0, Math.min(disc, subtotalPaise));
  return { valid: true, discountPaise: disc, freeDelivery: offer.discount_type === "free_delivery" };
}

module.exports = {
  ORDER_TRANSITIONS,
  canTransitionOrder,
  verifyWebhookHmac,
  emitAccountingEvent,
  queueNotification,
  evaluateCoupon,
};
