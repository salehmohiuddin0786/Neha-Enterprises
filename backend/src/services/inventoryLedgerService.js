const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");

function makeBalanceKey(productId, variantId, warehouseId) {
  return `${productId}:${variantId || "BASE"}:${warehouseId}`;
}

/**
 * Authoritative Single Perpetual Inventory Ledger Service.
 *
 * - Appends immutable `stock_movements` row
 * - Locks `stock_balances` row via `SELECT ... FOR UPDATE` inside caller transaction
 * - Recomputes `available_qty = sellable_qty - reserved_qty`
 * - Enforces idempotency_key uniqueness & prevents negative stock
 * - Optionally writes an idempotent `accounting_event_outbox` record for Phase 2E
 */
async function postStockMovement(
  {
    idempotencyKey,
    movementType,
    productId,
    variantId = null,
    warehouseId,
    quantity,
    unitCostPaise = null,
    referenceType = null,
    referenceId = null,
    reason = null,
    actorUserId = null,
    emitOutboxEvent = null,
  },
  transaction
) {
  const qty = Math.round(Number(quantity) || 0);
  if (!Number.isSafeInteger(qty) || qty <= 0) {
    throw Errors.validation("Movement quantity must be a positive integer.");
  }
  if (!idempotencyKey) {
    throw Errors.validation("idempotencyKey is required for stock posting.");
  }

  const seq = transaction.sequelize;

  // Idempotency guard: duplicate key returns cleanly without double-posting
  const [dup] = await seq.query(
    "SELECT id FROM stock_movements WHERE idempotency_key = ? LIMIT 1",
    { replacements: [idempotencyKey], transaction }
  );
  if (dup.length > 0) {
    return { duplicate: true, movementId: dup[0].id };
  }

  const balanceKey = makeBalanceKey(productId, variantId, warehouseId);

  // Ensure balance projection row exists, then lock FOR UPDATE
  await seq.query(
    `INSERT IGNORE INTO stock_balances
     (id, balance_key, product_id, variant_id, warehouse_id,
      physical_qty, sellable_qty, reserved_qty, available_qty,
      damaged_qty, quality_hold_qty, repair_qty, in_transit_qty, return_pending_qty,
      status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'active', NOW(3), NOW(3))`,
    { replacements: [newId(), balanceKey, productId, variantId, warehouseId], transaction }
  );

  const [balRows] = await seq.query(
    "SELECT * FROM stock_balances WHERE balance_key = ? FOR UPDATE",
    { replacements: [balanceKey], transaction }
  );
  const b = balRows[0];

  let physical = Number(b.physical_qty);
  let sellable = Number(b.sellable_qty);
  let reserved = Number(b.reserved_qty);
  let damaged = Number(b.damaged_qty);
  let qHold = Number(b.quality_hold_qty);
  let repair = Number(b.repair_qty);
  let inTransit = Number(b.in_transit_qty);
  let returnPending = Number(b.return_pending_qty);

  switch (movementType) {
    case "opening":
    case "purchase_receipt":
    case "sales_return":
    case "adj_positive":
      physical += qty;
      sellable += qty;
      break;
    case "quality_hold":
      physical += qty;
      qHold += qty;
      break;
    case "quality_release":
      if (qHold < qty) throw Errors.conflict("Insufficient quality-hold stock to release.");
      qHold -= qty;
      sellable += qty;
      break;
    case "reserve":
      if (sellable - reserved < qty) {
        throw Errors.conflict(`Insufficient available stock to reserve (available: ${sellable - reserved}, requested: ${qty}).`);
      }
      reserved += qty;
      break;
    case "release_reserve":
      if (reserved < qty) throw Errors.conflict("Cannot release more than reserved stock.");
      reserved -= qty;
      break;
    case "sales_issue":
      if (sellable < qty) throw Errors.conflict("Insufficient sellable stock for sales issue.");
      physical -= qty;
      sellable -= qty;
      break;
    case "purchase_return":
      if (sellable - reserved < qty) {
        throw Errors.conflict(`Insufficient available stock for purchase return (available: ${sellable - reserved}).`);
      }
      physical -= qty;
      sellable -= qty;
      break;
    case "transfer_dispatch":
      if (sellable - reserved < qty) {
        throw Errors.conflict(`Insufficient available stock to dispatch transfer (available: ${sellable - reserved}).`);
      }
      physical -= qty;
      sellable -= qty;
      inTransit += qty; // Tracked on source side as in-transit until destination receipt
      break;
    case "transfer_receipt":
      // Decrements source in-transit externally; destination receives physical + sellable
      physical += qty;
      sellable += qty;
      break;
    case "adj_negative":
    case "count_adj":
      if (sellable - reserved < qty) throw Errors.conflict("Negative stock prevented: insufficient available stock.");
      physical -= qty;
      sellable -= qty;
      break;
    case "damage":
      if (sellable - reserved < qty) throw Errors.conflict("Insufficient available stock to reclassify as damaged.");
      sellable -= qty;
      damaged += qty;
      break;
    case "repair":
      if (sellable - reserved < qty) throw Errors.conflict("Insufficient available stock to move to repair.");
      sellable -= qty;
      repair += qty;
      break;
    default:
      throw Errors.validation(`Unsupported movementType: ${movementType}`);
  }

  const available = sellable - reserved;
  if (physical < 0 || sellable < 0 || available < 0 || reserved < 0 || damaged < 0 || qHold < 0) {
    throw Errors.conflict("Stock invariant violation prevented (negative balance).");
  }

  const movementId = newId();
  await seq.query(
    `INSERT INTO stock_movements
     (id, idempotency_key, movement_type, product_id, variant_id, warehouse_id,
      quantity, unit_cost_paise, reference_type, reference_id, reason, actor_user_id, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'posted', NOW(3), NOW(3))`,
    {
      replacements: [
        movementId,
        idempotencyKey,
        movementType,
        productId,
        variantId,
        warehouseId,
        qty,
        unitCostPaise !== null ? Math.round(Number(unitCostPaise)) : null,
        referenceType,
        referenceId,
        reason,
        actorUserId,
      ],
      transaction,
    }
  );

  await seq.query(
    `UPDATE stock_balances
     SET physical_qty = ?, sellable_qty = ?, reserved_qty = ?, available_qty = ?,
         damaged_qty = ?, quality_hold_qty = ?, repair_qty = ?, in_transit_qty = ?,
         return_pending_qty = ?, updated_at = NOW(3)
     WHERE id = ?`,
    { replacements: [physical, sellable, reserved, available, damaged, qHold, repair, inTransit, returnPending, b.id], transaction }
  );

  if (emitOutboxEvent) {
    await seq.query(
      `INSERT IGNORE INTO accounting_event_outbox
       (id, event_key, event_type, entity_type, entity_id, payload_json, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(3), NOW(3))`,
      {
        replacements: [
          newId(),
          `INV-EVT:${idempotencyKey}`,
          emitOutboxEvent.eventType || movementType,
          emitOutboxEvent.entityType || "stock_movement",
          movementId,
          JSON.stringify({ productId, variantId, warehouseId, quantity: qty, unitCostPaise, ...emitOutboxEvent.payload }),
        ],
        transaction,
      }
    );
  }

  return {
    duplicate: false,
    movementId,
    balance: { physical, sellable, reserved, available, damaged, qualityHold: qHold, repair, inTransit, returnPending },
  };
}

module.exports = { makeBalanceKey, postStockMovement };
