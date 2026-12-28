const { withTransaction, sequelize } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { postStockMovement, makeBalanceKey } = require("../services/inventoryLedgerService");
const { nextDocumentNumber } = require("../services/documentNumberService");
const {
  KEY_VERSION,
  isValidImei,
  fingerprintIdentifier,
  maskIdentifier,
  encryptIdentifier,
  decryptIdentifier,
} = require("../services/identifierCryptoService");
const { computeFifoIssue, computeWeightedAverageIssue } = require("../services/inventoryValuationService");
const { recordAudit } = require("../services/auditService");

// ---- LOCATIONS ----
async function listLocations(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM locations WHERE status != 'archived' ORDER BY name ASC");
    return sendOk(res, { locations: rows });
  } catch (err) { return next(err); }
}

async function createLocation(req, res, next) {
  try {
    const { code, name, locationType, addressJson, contactPhone, contactEmail, operatingHours, inventoryEligible } = req.body;
    if (!code || !name) return next(Errors.validation("code and name are required."));
    const id = newId();
    await withTransaction(async (transaction) => {
      await sequelize.query(
        `INSERT INTO locations (id, code, name, location_type, address_json, contact_phone, contact_email, operating_hours, inventory_eligible, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
        {
          replacements: [
            id, String(code).trim().toUpperCase(), String(name).trim(),
            ["showroom", "retail_store", "warehouse", "service_centre", "pickup"].includes(locationType) ? locationType : "warehouse",
            addressJson ? JSON.stringify(addressJson) : null,
            contactPhone || null, contactEmail || null, operatingHours || null,
            inventoryEligible === false ? 0 : 1,
          ],
          transaction,
        }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "location.created", entityType: "location", entityId: id, requestId: res.locals.requestId, after: { code, name }, ipAddress: req.ip }, { transaction });
    });
    const [[row]] = await sequelize.query("SELECT * FROM locations WHERE id = ?", { replacements: [id] });
    return sendOk(res, { location: row }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- WAREHOUSES ----
async function listWarehouses(_req, res, next) {
  try {
    const [rows] = await sequelize.query(
      `SELECT w.*, l.name AS location_name, l.code AS location_code
       FROM warehouses w JOIN locations l ON l.id = w.location_id
       WHERE w.status != 'archived' ORDER BY w.name ASC`
    );
    return sendOk(res, { warehouses: rows });
  } catch (err) { return next(err); }
}

async function createWarehouse(req, res, next) {
  try {
    const { code, name, locationId, capacityUnits, tracksPositions } = req.body;
    if (!code || !name || !locationId) return next(Errors.validation("code, name, and locationId are required."));
    const id = newId();
    await withTransaction(async (transaction) => {
      await sequelize.query(
        `INSERT INTO warehouses (id, code, name, location_id, capacity_units, tracks_positions, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
        { replacements: [id, String(code).trim().toUpperCase(), String(name).trim(), locationId, capacityUnits ?? null, tracksPositions ? 1 : 0], transaction }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "warehouse.created", entityType: "warehouse", entityId: id, requestId: res.locals.requestId, after: { code, name, locationId }, ipAddress: req.ip }, { transaction });
    });
    const [[row]] = await sequelize.query("SELECT * FROM warehouses WHERE id = ?", { replacements: [id] });
    return sendOk(res, { warehouse: row }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- BALANCES, MOVEMENTS & OPENING STOCK ----
async function listBalances(req, res, next) {
  try {
    const wh = req.query.warehouseId || null;
    const prod = req.query.productId || null;
    const clauses = ["1=1"];
    const repl = [];
    if (wh) { clauses.push("sb.warehouse_id = ?"); repl.push(wh); }
    if (prod) { clauses.push("sb.product_id = ?"); repl.push(prod); }
    const [rows] = await sequelize.query(
      `SELECT sb.*, p.title AS product_title, p.sku AS product_sku, w.name AS warehouse_name, w.code AS warehouse_code
       FROM stock_balances sb
       JOIN products p ON p.id = sb.product_id
       JOIN warehouses w ON w.id = sb.warehouse_id
       WHERE ${clauses.join(" AND ")}
       ORDER BY p.title ASC`,
      { replacements: repl }
    );
    return sendOk(res, { balances: rows });
  } catch (err) { return next(err); }
}

async function listMovements(req, res, next) {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const clauses = ["1=1"];
    const repl = [];
    if (req.query.productId) { clauses.push("product_id = ?"); repl.push(req.query.productId); }
    if (req.query.warehouseId) { clauses.push("warehouse_id = ?"); repl.push(req.query.warehouseId); }
    repl.push(limit);
    const [rows] = await sequelize.query(
      `SELECT * FROM stock_movements WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC LIMIT ?`,
      { replacements: repl }
    );
    return sendOk(res, { movements: rows });
  } catch (err) { return next(err); }
}

async function postOpeningStock(req, res, next) {
  try {
    const { productId, variantId = null, warehouseId, quantity, unitCostPaise = null, reason = "Opening stock", idempotencyKey } = req.body;
    if (!productId || !warehouseId || !quantity) return next(Errors.validation("productId, warehouseId, and quantity are required."));
    const key = idempotencyKey || `OPEN:${productId}:${variantId || "BASE"}:${warehouseId}`;

    const out = await withTransaction(async (transaction) => {
      const m = await postStockMovement(
        {
          idempotencyKey: key,
          movementType: "opening",
          productId, variantId, warehouseId, quantity,
          unitCostPaise,
          referenceType: "opening_stock",
          referenceId: key,
          reason,
          actorUserId: req.auth.user.id,
          emitOutboxEvent: { eventType: "inventory.opening_stock", payload: { reason } },
        },
        transaction
      );
      if (!m.duplicate && unitCostPaise !== null) {
        await sequelize.query(
          `INSERT INTO inventory_cost_layers (id, product_id, variant_id, warehouse_id, source_type, source_id, received_qty, remaining_qty, unit_cost_paise, landed_cost_paise, received_at, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'opening', ?, ?, ?, ?, 0, NOW(3), 'open', NOW(3), NOW(3))`,
          { replacements: [newId(), productId, variantId, warehouseId, m.movementId, Math.round(Number(quantity)), Math.round(Number(quantity)), Math.round(Number(unitCostPaise))], transaction }
        );
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "inventory.opening_posted", entityType: "stock_movement", entityId: m.movementId, requestId: res.locals.requestId, after: { productId, warehouseId, quantity }, ipAddress: req.ip }, { transaction });
      return m;
    });
    return sendOk(res, out, { status: out.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

// ---- RESERVATIONS (concurrency-safe SELECT FOR UPDATE) ----
async function createReservation(req, res, next) {
  try {
    const { items = [], purpose = "checkout", expiresMinutes = 15, idempotencyKey = null } = req.body;
    if (!Array.isArray(items) || items.length === 0) return next(Errors.validation("At least one reservation item is required."));

    const out = await withTransaction(async (transaction) => {
      if (idempotencyKey) {
        const [dup] = await sequelize.query("SELECT * FROM stock_reservations WHERE idempotency_key = ? LIMIT 1", { replacements: [idempotencyKey], transaction });
        if (dup.length > 0) return { duplicate: true, reservation: dup[0] };
      }
      const reference = await nextDocumentNumber("RSV", transaction);
      const resId = newId();
      const expiresAt = new Date(Date.now() + Math.max(1, Number(expiresMinutes)) * 60000);
      await sequelize.query(
        `INSERT INTO stock_reservations (id, reference, idempotency_key, purpose, expires_at, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, NOW(3), NOW(3))`,
        { replacements: [resId, reference, idempotencyKey, purpose, expiresAt, req.auth?.user?.id || null], transaction }
      );

      // Deterministic lock ordering by balance key to prevent deadlocks
      const sorted = [...items].sort((a, b) =>
        makeBalanceKey(a.productId, a.variantId, a.warehouseId).localeCompare(makeBalanceKey(b.productId, b.variantId, b.warehouseId))
      );
      for (const it of sorted) {
        await postStockMovement(
          {
            idempotencyKey: `RSV:${resId}:${it.productId}:${it.variantId || "BASE"}:${it.warehouseId}`,
            movementType: "reserve",
            productId: it.productId, variantId: it.variantId || null, warehouseId: it.warehouseId,
            quantity: it.quantity,
            referenceType: "stock_reservation",
            referenceId: resId,
            reason: purpose,
            actorUserId: req.auth?.user?.id || null,
          },
          transaction
        );
        await sequelize.query(
          `INSERT INTO stock_reservation_items (id, reservation_id, product_id, variant_id, warehouse_id, quantity, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
          { replacements: [newId(), resId, it.productId, it.variantId || null, it.warehouseId, Math.round(Number(it.quantity))], transaction }
        );
      }
      await recordAudit({ actorUserId: req.auth?.user?.id || null, actorRole: req.auth?.access?.roles?.[0] || "system", action: "reservation.created", entityType: "stock_reservation", entityId: resId, requestId: res.locals.requestId, after: { reference, itemCount: sorted.length }, ipAddress: req.ip }, { transaction });
      return { duplicate: false, reservation: { id: resId, reference, expiresAt, status: "active" } };
    });
    return sendOk(res, out, { status: out.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

async function releaseReservation(req, res, next) {
  try {
    const resId = req.params.id;
    const releaseQtyOverride = req.body.quantity ? Math.round(Number(req.body.quantity)) : null;
    await withTransaction(async (transaction) => {
      const [[rsv]] = await sequelize.query("SELECT * FROM stock_reservations WHERE id = ? FOR UPDATE", { replacements: [resId], transaction });
      if (!rsv) throw Errors.notFound("Reservation not found.");
      if (rsv.status !== "active") throw Errors.conflict(`Reservation is already ${rsv.status}.`);
      const [items] = await sequelize.query("SELECT * FROM stock_reservation_items WHERE reservation_id = ? AND status = 'active'", { replacements: [resId], transaction });
      for (const it of items) {
        const qtyToRelease = releaseQtyOverride ? Math.min(Number(it.quantity), releaseQtyOverride) : Number(it.quantity);
        await postStockMovement(
          {
            idempotencyKey: `REL:${resId}:${it.id}:${Date.now()}`,
            movementType: "release_reserve",
            productId: it.product_id, variantId: it.variant_id, warehouseId: it.warehouse_id,
            quantity: qtyToRelease,
            referenceType: "stock_reservation",
            referenceId: resId,
            reason: req.body.reason || "Reservation released",
            actorUserId: req.auth?.user?.id || null,
          },
          transaction
        );
        if (qtyToRelease >= Number(it.quantity)) {
          await sequelize.query("UPDATE stock_reservation_items SET status = 'released', updated_at = NOW(3) WHERE id = ?", { replacements: [it.id], transaction });
        } else {
          await sequelize.query("UPDATE stock_reservation_items SET quantity = quantity - ?, updated_at = NOW(3) WHERE id = ?", { replacements: [qtyToRelease, it.id], transaction });
        }
      }
      if (!releaseQtyOverride) {
        await sequelize.query("UPDATE stock_reservations SET status = 'released', updated_at = NOW(3) WHERE id = ?", { replacements: [resId], transaction });
      }
      await recordAudit({ actorUserId: req.auth?.user?.id || null, actorRole: req.auth?.access?.roles?.[0] || "system", action: "reservation.released", entityType: "stock_reservation", entityId: resId, requestId: res.locals.requestId, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { released: true, id: resId });
  } catch (err) { return next(err); }
}

// ---- TRANSFERS (Dispatch -> In-Transit -> Receive) ----
async function createTransfer(req, res, next) {
  try {
    const { sourceWarehouseId, destWarehouseId, items = [], reason = "" } = req.body;
    if (!sourceWarehouseId || !destWarehouseId || sourceWarehouseId === destWarehouseId || !items.length) {
      return next(Errors.validation("Valid distinct sourceWarehouseId, destWarehouseId, and items are required."));
    }
    const created = await withTransaction(async (transaction) => {
      const reference = await nextDocumentNumber("TRF", transaction);
      const id = newId();
      await sequelize.query(
        `INSERT INTO stock_transfers (id, reference, source_warehouse_id, dest_warehouse_id, reason, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'approved', ?, NOW(3), NOW(3))`,
        { replacements: [id, reference, sourceWarehouseId, destWarehouseId, reason || null, req.auth.user.id], transaction }
      );
      for (const it of items) {
        await sequelize.query(
          `INSERT INTO stock_transfer_items (id, transfer_id, product_id, variant_id, requested_qty, dispatched_qty, received_qty, unit_cost_paise, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, 0, ?, 'open', NOW(3), NOW(3))`,
          { replacements: [newId(), id, it.productId, it.variantId || null, Math.round(Number(it.quantity)), it.unitCostPaise ?? null], transaction }
        );
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "transfer.created", entityType: "stock_transfer", entityId: id, requestId: res.locals.requestId, after: { reference }, ipAddress: req.ip }, { transaction });
      return { id, reference, status: "approved" };
    });
    return sendOk(res, { transfer: created }, { status: 201 });
  } catch (err) { return next(err); }
}

async function dispatchTransfer(req, res, next) {
  try {
    const trfId = req.params.id;
    await withTransaction(async (transaction) => {
      const [[trf]] = await sequelize.query("SELECT * FROM stock_transfers WHERE id = ? FOR UPDATE", { replacements: [trfId], transaction });
      if (!trf) throw Errors.notFound("Transfer not found.");
      if (trf.status !== "approved") throw Errors.conflict(`Transfer cannot be dispatched from status '${trf.status}'.`);
      const [items] = await sequelize.query("SELECT * FROM stock_transfer_items WHERE transfer_id = ?", { replacements: [trfId], transaction });
      for (const it of items) {
        await postStockMovement(
          {
            idempotencyKey: `TRF-DISP:${trfId}:${it.id}`,
            movementType: "transfer_dispatch",
            productId: it.product_id, variantId: it.variant_id, warehouseId: trf.source_warehouse_id,
            quantity: it.requested_qty,
            unitCostPaise: it.unit_cost_paise,
            referenceType: "stock_transfer", referenceId: trfId,
            reason: `Dispatch ${trf.reference}`,
            actorUserId: req.auth.user.id,
          },
          transaction
        );
        await sequelize.query("UPDATE stock_transfer_items SET dispatched_qty = requested_qty, status = 'dispatched', updated_at = NOW(3) WHERE id = ?", { replacements: [it.id], transaction });
      }
      await sequelize.query("UPDATE stock_transfers SET status = 'dispatched', dispatched_at = NOW(3), approved_by = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [req.auth.user.id, trfId], transaction });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "transfer.dispatched", entityType: "stock_transfer", entityId: trfId, requestId: res.locals.requestId, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { dispatched: true, id: trfId });
  } catch (err) { return next(err); }
}

async function receiveTransfer(req, res, next) {
  try {
    const trfId = req.params.id;
    await withTransaction(async (transaction) => {
      const [[trf]] = await sequelize.query("SELECT * FROM stock_transfers WHERE id = ? FOR UPDATE", { replacements: [trfId], transaction });
      if (!trf) throw Errors.notFound("Transfer not found.");
      if (!["dispatched", "partially_received"].includes(trf.status)) throw Errors.conflict(`Transfer cannot be received from status '${trf.status}'.`);
      const [items] = await sequelize.query("SELECT * FROM stock_transfer_items WHERE transfer_id = ?", { replacements: [trfId], transaction });
      for (const it of items) {
        const remaining = Number(it.dispatched_qty) - Number(it.received_qty);
        if (remaining <= 0) continue;
        // Decrement source in_transit atomically
        const srcKey = makeBalanceKey(it.product_id, it.variant_id, trf.source_warehouse_id);
        await sequelize.query("UPDATE stock_balances SET in_transit_qty = GREATEST(0, in_transit_qty - ?), updated_at = NOW(3) WHERE balance_key = ?", { replacements: [remaining, srcKey], transaction });
        await postStockMovement(
          {
            idempotencyKey: `TRF-RECV:${trfId}:${it.id}:${remaining}`,
            movementType: "transfer_receipt",
            productId: it.product_id, variantId: it.variant_id, warehouseId: trf.dest_warehouse_id,
            quantity: remaining,
            unitCostPaise: it.unit_cost_paise,
            referenceType: "stock_transfer", referenceId: trfId,
            reason: `Receive ${trf.reference}`,
            actorUserId: req.auth.user.id,
          },
          transaction
        );
        await sequelize.query("UPDATE stock_transfer_items SET received_qty = dispatched_qty, status = 'received', updated_at = NOW(3) WHERE id = ?", { replacements: [it.id], transaction });
      }
      await sequelize.query("UPDATE stock_transfers SET status = 'received', received_at = NOW(3), updated_at = NOW(3) WHERE id = ?", { replacements: [trfId], transaction });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "transfer.received", entityType: "stock_transfer", entityId: trfId, requestId: res.locals.requestId, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { received: true, id: trfId });
  } catch (err) { return next(err); }
}

// ---- ADJUSTMENTS (positive, negative, damage, repair, quality_hold, quality_release) ----
async function postAdjustment(req, res, next) {
  try {
    const { warehouseId, adjustmentType, reason, supportingRef = null, items = [] } = req.body;
    const typeMap = {
      positive: "adj_positive", negative: "adj_negative", damage: "damage",
      repair: "repair", quality_hold: "quality_hold", quality_release: "quality_release",
    };
    const mvType = typeMap[adjustmentType];
    if (!warehouseId || !mvType || !reason || !items.length) {
      return next(Errors.validation("warehouseId, valid adjustmentType, reason, and items are required."));
    }
    const created = await withTransaction(async (transaction) => {
      const reference = await nextDocumentNumber("ADJ", transaction);
      const id = newId();
      await sequelize.query(
        `INSERT INTO stock_adjustments (id, reference, warehouse_id, adjustment_type, reason, supporting_ref, requested_by, approved_by, posted_at, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3), 'posted', NOW(3), NOW(3))`,
        { replacements: [id, reference, warehouseId, adjustmentType, reason, supportingRef, req.auth.user.id, req.auth.user.id], transaction }
      );
      for (const it of items) {
        await postStockMovement(
          {
            idempotencyKey: `ADJ:${id}:${it.productId}:${it.variantId || "BASE"}`,
            movementType: mvType,
            productId: it.productId, variantId: it.variantId || null, warehouseId,
            quantity: it.quantity,
            referenceType: "stock_adjustment", referenceId: id,
            reason, actorUserId: req.auth.user.id,
            emitOutboxEvent: { eventType: `inventory.adjustment_${adjustmentType}`, payload: { reason } },
          },
          transaction
        );
        await sequelize.query(
          `INSERT INTO stock_adjustment_items (id, adjustment_id, product_id, variant_id, quantity, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
          { replacements: [newId(), id, it.productId, it.variantId || null, Math.round(Number(it.quantity))], transaction }
        );
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "inventory.adjusted", entityType: "stock_adjustment", entityId: id, requestId: res.locals.requestId, after: { reference, adjustmentType, reason }, ipAddress: req.ip }, { transaction });
      return { id, reference, status: "posted" };
    });
    return sendOk(res, { adjustment: created }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- PHYSICAL STOCK COUNT ----
async function createStockCount(req, res, next) {
  try {
    const { warehouseId, countType = "cycle", items = [] } = req.body;
    if (!warehouseId || !items.length) return next(Errors.validation("warehouseId and items are required."));
    const result = await withTransaction(async (transaction) => {
      const reference = await nextDocumentNumber("CNT", transaction);
      const countId = newId();
      await sequelize.query(
        `INSERT INTO stock_counts (id, reference, warehouse_id, count_type, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'counted', ?, NOW(3), NOW(3))`,
        { replacements: [countId, reference, warehouseId, countType, req.auth.user.id], transaction }
      );
      const rows = [];
      for (const it of items) {
        const bKey = makeBalanceKey(it.productId, it.variantId || null, warehouseId);
        const [bal] = await sequelize.query("SELECT physical_qty FROM stock_balances WHERE balance_key = ?", { replacements: [bKey], transaction });
        const expected = bal.length ? Number(bal[0].physical_qty) : 0;
        const counted = Math.round(Number(it.countedQty));
        const variance = counted - expected;
        await sequelize.query(
          `INSERT INTO stock_count_items (id, count_id, product_id, variant_id, expected_qty, counted_qty, variance_qty, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'counted', NOW(3), NOW(3))`,
          { replacements: [newId(), countId, it.productId, it.variantId || null, expected, counted, variance], transaction }
        );
        rows.push({ productId: it.productId, expected, counted, variance });
      }
      return { id: countId, reference, items: rows };
    });
    return sendOk(res, { stockCount: result }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- SERIAL / IMEI (ENCRYPTED AT REST, MASKED BY DEFAULT) ----
async function registerSerial(req, res, next) {
  try {
    const { productId, variantId = null, warehouseId, serialNumber = null, imei1 = null, imei2 = null, conditionType = "Brand New", cosmeticGrade = null, batteryHealth = null, acquisitionCostPaise = null, goodsReceiptId = null } = req.body;
    if (!productId || !warehouseId || (!serialNumber && !imei1)) {
      return next(Errors.validation("productId, warehouseId, and at least serialNumber or imei1 are required."));
    }
    if (imei1 && !isValidImei(imei1)) return next(Errors.validation("IMEI 1 failed 15-digit Luhn checksum validation."));
    if (imei2 && !isValidImei(imei2)) return next(Errors.validation("IMEI 2 failed 15-digit Luhn checksum validation."));

    const id = newId();
    const sHash = fingerprintIdentifier(serialNumber);
    const i1Hash = fingerprintIdentifier(imei1);
    const i2Hash = fingerprintIdentifier(imei2);

    await withTransaction(async (transaction) => {
      await sequelize.query(
        `INSERT INTO inventory_serials
         (id, product_id, variant_id, warehouse_id, goods_receipt_id,
          serial_enc, serial_hash, serial_masked, imei1_enc, imei1_hash, imei1_masked, imei2_enc, imei2_hash, imei2_masked,
          key_version, condition_type, cosmetic_grade, battery_health, acquisition_cost_paise,
          inspection_status, device_status, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'quality_hold', 'active', NOW(3), NOW(3))`,
        {
          replacements: [
            id, productId, variantId, warehouseId, goodsReceiptId,
            encryptIdentifier(serialNumber), sHash, maskIdentifier(serialNumber),
            encryptIdentifier(imei1), i1Hash, maskIdentifier(imei1),
            encryptIdentifier(imei2), i2Hash, maskIdentifier(imei2),
            KEY_VERSION, conditionType, cosmeticGrade, batteryHealth, acquisitionCostPaise,
          ],
          transaction,
        }
      );
      await sequelize.query(
        `INSERT INTO inventory_serial_events (id, serial_id, event_type, to_status, notes, actor_user_id, status, created_at, updated_at)
         VALUES (?, ?, 'registered', 'quality_hold', 'Awaiting inspection', ?, 'recorded', NOW(3), NOW(3))`,
        { replacements: [newId(), id, req.auth.user.id], transaction }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "serial.registered", entityType: "inventory_serial", entityId: id, requestId: res.locals.requestId, after: { serialMasked: maskIdentifier(serialNumber), imei1Masked: maskIdentifier(imei1) }, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { id, serialMasked: maskIdentifier(serialNumber), imei1Masked: maskIdentifier(imei1), deviceStatus: "quality_hold" }, { status: 201 });
  } catch (err) { return next(err); }
}

async function listSerials(req, res, next) {
  try {
    const reveal = req.query.reveal === "true";
    if (reveal && !req.auth.access.roles.includes("super-admin") && !req.auth.access.roles.includes("admin")) {
      return next(Errors.forbidden("Revealing unmasked serial/IMEI identifiers is restricted to Owner/Admin."));
    }
    const [rows] = await sequelize.query("SELECT * FROM inventory_serials WHERE status = 'active' ORDER BY created_at DESC LIMIT 100");
    if (reveal) {
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "serial.sensitive_reveal", entityType: "inventory_serial", requestId: res.locals.requestId, after: { count: rows.length }, ipAddress: req.ip });
    }
    return sendOk(res, {
      serials: rows.map((r) => ({
        id: r.id,
        productId: r.product_id,
        variantId: r.variant_id,
        warehouseId: r.warehouse_id,
        serialMasked: r.serial_masked,
        imei1Masked: r.imei1_masked,
        ...(reveal ? { serialPlain: decryptIdentifier(r.serial_enc), imei1Plain: decryptIdentifier(r.imei1_enc) } : {}),
        conditionType: r.condition_type,
        cosmeticGrade: r.cosmetic_grade,
        batteryHealth: r.battery_health,
        inspectionStatus: r.inspection_status,
        deviceStatus: r.device_status,
      })),
    });
  } catch (err) { return next(err); }
}

async function inspectSerial(req, res, next) {
  try {
    const { inspectionStatus, notes = "", cosmeticGrade = null } = req.body;
    if (!["passed", "failed", "repair_required", "supplier_return"].includes(inspectionStatus)) {
      return next(Errors.validation("Invalid inspectionStatus."));
    }
    const devStatus = inspectionStatus === "passed" ? "in_stock" : inspectionStatus === "repair_required" ? "repair" : "damaged";
    await withTransaction(async (transaction) => {
      const [[row]] = await sequelize.query("SELECT * FROM inventory_serials WHERE id = ? FOR UPDATE", { replacements: [req.params.id], transaction });
      if (!row) throw Errors.notFound("Serial unit not found.");
      await sequelize.query(
        "UPDATE inventory_serials SET inspection_status = ?, inspection_notes = ?, cosmetic_grade = COALESCE(?, cosmetic_grade), device_status = ?, updated_at = NOW(3) WHERE id = ?",
        { replacements: [inspectionStatus, notes, cosmeticGrade, devStatus, row.id], transaction }
      );
      await sequelize.query(
        `INSERT INTO inventory_serial_events (id, serial_id, event_type, from_status, to_status, notes, actor_user_id, status, created_at, updated_at)
         VALUES (?, ?, 'inspection', ?, ?, ?, ?, 'recorded', NOW(3), NOW(3))`,
        { replacements: [newId(), row.id, row.device_status, devStatus, notes || inspectionStatus, req.auth.user.id], transaction }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "serial.inspected", entityType: "inventory_serial", entityId: row.id, requestId: res.locals.requestId, after: { inspectionStatus, devStatus }, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { id: req.params.id, inspectionStatus, deviceStatus: devStatus });
  } catch (err) { return next(err); }
}

// ---- VALUATION REPORT & PUBLIC AVAILABILITY ----
async function valuationPreview(req, res, next) {
  try {
    if (!req.auth.access.sensitiveFlags.canViewCostAndMargins) {
      return next(Errors.forbidden("Inventory valuation requires cost access."));
    }
    const productId = req.query.productId;
    const issueQty = Number(req.query.issueQty || 0);
    const [layers] = await sequelize.query(
      "SELECT remaining_qty AS qty, unit_cost_paise AS unitCostPaise FROM inventory_cost_layers WHERE product_id = ? AND status = 'open' ORDER BY received_at ASC",
      { replacements: [productId] }
    );
    return sendOk(res, {
      productId,
      policyNotice: "Commercial accounting policy (FIFO vs Weighted-Average) requires owner/CA approval.",
      fifo: computeFifoIssue(layers, issueQty),
      weightedAverage: computeWeightedAverageIssue(layers, issueQty),
    });
  } catch (err) { return next(err); }
}

async function getPublicAvailability(req, res, next) {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase();
    const [[prod]] = await sequelize.query("SELECT id, availability_status FROM products WHERE slug = ? AND status = 'active' AND is_test_fixture = 0 LIMIT 1", { replacements: [slug] });
    if (!prod) return next(Errors.notFound("Product not found."));
    const [[sumRow]] = await sequelize.query("SELECT COALESCE(SUM(available_qty), 0) AS avail FROM stock_balances WHERE product_id = ?", { replacements: [prod.id] });
    const avail = Number(sumRow?.avail || 0);
    // NEVER expose exact warehouse quantities, costs, or serial/IMEI numbers publicly
    const [[hasAnyBalance]] = await sequelize.query("SELECT COUNT(*) AS cnt FROM stock_balances WHERE product_id = ?", { replacements: [prod.id] });
    const availability = Number(hasAnyBalance?.cnt || 0) === 0
      ? "availability_pending"
      : avail > 0
      ? "in_stock"
      : "out_of_stock";
    return sendOk(res, { slug, availability, purchasable: availability === "in_stock" });
  } catch (err) { return next(err); }
}

async function listLowStock(_req, res, next) {
  try {
    const [rows] = await sequelize.query(
      `SELECT sb.product_id, sb.warehouse_id, sb.available_qty, sb.reserved_qty, p.title, p.sku, COALESCE(tc.reorder_threshold, 5) AS threshold
       FROM stock_balances sb
       JOIN products p ON p.id = sb.product_id
       LEFT JOIN product_tracking_configs tc ON tc.product_id = sb.product_id AND tc.variant_id IS NULL
       WHERE sb.available_qty <= COALESCE(tc.reorder_threshold, 5)
       ORDER BY sb.available_qty ASC`
    );
    return sendOk(res, { alerts: rows });
  } catch (err) { return next(err); }
}

module.exports = {
  listLocations,
  createLocation,
  listWarehouses,
  createWarehouse,
  listBalances,
  listMovements,
  postOpeningStock,
  createReservation,
  releaseReservation,
  createTransfer,
  dispatchTransfer,
  receiveTransfer,
  postAdjustment,
  createStockCount,
  registerSerial,
  listSerials,
  inspectSerial,
  valuationPreview,
  getPublicAvailability,
  listLowStock,
};
