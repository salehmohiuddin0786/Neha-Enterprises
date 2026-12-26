/**
 * Perpetual Stock Movement Ledger Engine.
 *
 * Single source of truth for inventory:
 * Stock totals are ALWAYS derived from immutable movement entries —
 * never duplicated into contradictory counters.
 * Prevents negative available stock and duplicate receipt posting.
 */

export const MOVEMENT_TYPES = [
  "opening",
  "purchase_receipt",
  "sale",
  "reserve",
  "release_reserve",
  "return_restock",
  "damage",
  "adjustment_in",
  "adjustment_out",
  "transfer_out",
  "transfer_in",
];

export function deriveStockBySku(movements = [], locationId = null) {
  const map = {};
  const ensure = (sku) => {
    if (!map[sku]) {
      map[sku] = {
        sku,
        opening: 0,
        purchased: 0,
        sold: 0,
        reserved: 0,
        returned: 0,
        damaged: 0,
        inTransit: 0,
        adjusted: 0,
        onHand: 0,
        available: 0,
      };
    }
    return map[sku];
  };

  for (const m of Array.isArray(movements) ? movements : []) {
    if (!m || !m.sku) continue;
    if (locationId && m.locationId !== locationId) continue;
    const qty = Math.max(0, Number(m.quantity) || 0);
    const row = ensure(m.sku);

    switch (m.type) {
      case "opening":
        row.opening += qty;
        row.onHand += qty;
        break;
      case "purchase_receipt":
        row.purchased += qty;
        row.onHand += qty;
        break;
      case "sale":
        row.sold += qty;
        row.onHand -= qty;
        break;
      case "reserve":
        row.reserved += qty;
        break;
      case "release_reserve":
        row.reserved = Math.max(0, row.reserved - qty);
        break;
      case "return_restock":
        row.returned += qty;
        row.onHand += qty;
        break;
      case "damage":
        row.damaged += qty;
        row.onHand -= qty;
        break;
      case "adjustment_in":
        row.adjusted += qty;
        row.onHand += qty;
        break;
      case "adjustment_out":
        row.adjusted -= qty;
        row.onHand -= qty;
        break;
      case "transfer_out":
        row.onHand -= qty;
        row.inTransit += qty;
        break;
      case "transfer_in":
        row.inTransit = Math.max(0, row.inTransit - qty);
        row.onHand += qty;
        break;
      default:
        break;
    }
  }

  for (const row of Object.values(map)) {
    row.available = row.onHand - row.reserved;
  }

  return map;
}

export function postStockMovement(
  movements = [],
  newMovement = {},
  { allowBackorder = false } = {}
) {
  const qty = Number(newMovement.quantity);
  if (!newMovement.sku || !MOVEMENT_TYPES.includes(newMovement.type) || !Number.isFinite(qty) || qty <= 0) {
    return { ok: false, error: "Invalid stock movement parameters.", movements };
  }

  // Duplicate posting guard (e.g. approving same goods receipt twice)
  if (
    newMovement.sourceRef &&
    movements.some(
      (m) => m.sourceRef === newMovement.sourceRef && m.sku === newMovement.sku && m.type === newMovement.type
    )
  ) {
    return {
      ok: false,
      error: `Duplicate stock posting blocked for reference ${newMovement.sourceRef}.`,
      movements,
    };
  }

  const outbound = ["sale", "damage", "adjustment_out", "transfer_out", "reserve"].includes(
    newMovement.type
  );
  if (outbound && !allowBackorder) {
    const current = deriveStockBySku(movements, newMovement.locationId || null)[newMovement.sku];
    const avail = current ? current.available : 0;
    if (avail - qty < 0) {
      return {
        ok: false,
        error: `Insufficient available stock for ${newMovement.sku} (available: ${avail}, requested: ${qty}).`,
        movements,
      };
    }
  }

  const entry = {
    id: `MOV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5)}`,
    at: new Date().toISOString(),
    ...newMovement,
    quantity: qty,
  };

  return { ok: true, entry, movements: [entry, ...movements] };
}

export function createBalancedTransfer({
  movements = [],
  sku,
  fromLocationId,
  toLocationId,
  quantity,
  sourceRef,
  actor = "demo-admin",
}) {
  if (!fromLocationId || !toLocationId || fromLocationId === toLocationId) {
    return { ok: false, error: "Source and destination locations must differ.", movements };
  }
  const outRes = postStockMovement(movements, {
    sku,
    type: "transfer_out",
    quantity,
    locationId: fromLocationId,
    sourceRef: `${sourceRef}-OUT`,
    actor,
    note: `Transfer to ${toLocationId}`,
  });
  if (!outRes.ok) return outRes;

  const inRes = postStockMovement(outRes.movements, {
    sku,
    type: "transfer_in",
    quantity,
    locationId: toLocationId,
    sourceRef: `${sourceRef}-IN`,
    actor,
    note: `Transfer from ${fromLocationId}`,
  });
  return inRes;
}
