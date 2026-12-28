const { withTransaction, sequelize } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId, generateOpaqueToken } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { nextDocumentNumber } = require("../services/documentNumberService");
const { postStockMovement } = require("../services/inventoryLedgerService");
const { calculateLineGst, paiseToWordsINR } = require("../services/gstTaxService");
const { emitAccountingEvent } = require("../services/orderEngineService");
const { recordAudit } = require("../services/auditService");

// ---- POS CASHIER SESSIONS & RECONCILIATION ----
async function openPosSession(req, res, next) {
  try {
    const { warehouseId, openingCashPaise = 0 } = req.body;
    if (!warehouseId) return next(Errors.validation("warehouseId is required."));
    const created = await withTransaction(async (transaction) => {
      const ref = await nextDocumentNumber("POS", transaction);
      const id = newId();
      const openCash = Math.max(0, Math.round(Number(openingCashPaise)));
      await sequelize.query(
        "INSERT INTO pos_sessions (id, reference, cashier_user_id, warehouse_id, opening_cash_paise, expected_cash_paise, opened_at, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NOW(3), 'open', NOW(3), NOW(3))",
        { replacements: [id, ref, req.auth.user.id, warehouseId, openCash, openCash], transaction }
      );
      await sequelize.query(
        "INSERT INTO pos_cash_movements (id, pos_session_id, movement_type, amount_paise, reason, actor_user_id, status, created_at, updated_at) VALUES (?, ?, 'opening', ?, 'Opening float', ?, 'recorded', NOW(3), NOW(3))",
        { replacements: [newId(), id, openCash, req.auth.user.id], transaction }
      );
      return { id, reference: ref, openingCashPaise: openCash, status: "open" };
    });
    return sendOk(res, { session: created }, { status: 201 });
  } catch (err) { return next(err); }
}

async function closePosSession(req, res, next) {
  try {
    const { closingCashPaise = 0 } = req.body;
    const out = await withTransaction(async (transaction) => {
      const [[sess]] = await sequelize.query("SELECT * FROM pos_sessions WHERE id = ? FOR UPDATE", { replacements: [req.params.id], transaction });
      if (!sess || sess.status !== "open") throw Errors.conflict("Open POS session not found.");
      const [mvs] = await sequelize.query("SELECT movement_type, amount_paise FROM pos_cash_movements WHERE pos_session_id = ?", { replacements: [sess.id], transaction });
      let expected = 0;
      for (const m of mvs) {
        if (["opening", "sale_cash", "cash_in"].includes(m.movement_type)) expected += Number(m.amount_paise);
        else if (["cash_out", "refund_cash"].includes(m.movement_type)) expected -= Number(m.amount_paise);
      }
      const closing = Math.max(0, Math.round(Number(closingCashPaise)));
      const variance = closing - expected;
      await sequelize.query(
        "UPDATE pos_sessions SET expected_cash_paise = ?, closing_cash_paise = ?, variance_paise = ?, closed_at = NOW(3), status = 'closed', updated_at = NOW(3) WHERE id = ?",
        { replacements: [expected, closing, variance, sess.id], transaction }
      );
      return { id: sess.id, expectedCashPaise: expected, closingCashPaise: closing, variancePaise: variance, status: "closed" };
    });
    return sendOk(res, { session: out });
  } catch (err) { return next(err); }
}

// Atomic POS Sale (split payment + optional serial allocation + stock issue + cash drawer + invoice snapshot + outbox!)
async function completePosSale(req, res, next) {
  try {
    const {
      posSessionId = null,
      warehouseId,
      customerId,
      items = [],
      payments = [], // [{ method: 'cash'|'upi'|..., amountPaise }]
      manualDiscountPaise = 0,
      taxRateBps = 0,
      idempotencyKey,
    } = req.body;
    if (!warehouseId || !customerId || !items.length || !idempotencyKey) {
      return next(Errors.validation("warehouseId, customerId, items, and idempotencyKey are required."));
    }

    const out = await withTransaction(async (transaction) => {
      const [dup] = await sequelize.query("SELECT * FROM orders WHERE idempotency_key = ? LIMIT 1", { replacements: [idempotencyKey], transaction });
      if (dup.length > 0) return { duplicate: true, order: dup[0] };

      let subtotal = 0;
      const resolved = [];
      for (const it of items) {
        const [[pr]] = await sequelize.query(
          `SELECT p.id, p.title, p.sku, COALESCE(pvpr.selling_price_paise, bpr.selling_price_paise) AS sell_paise, COALESCE(pvpr.tax_mode, bpr.tax_mode, 'unconfigured') AS tax_mode
           FROM products p
           LEFT JOIN product_prices bpr ON bpr.product_id = p.id AND bpr.variant_id IS NULL AND bpr.status = 'active'
           LEFT JOIN product_prices pvpr ON pvpr.product_id = p.id AND pvpr.variant_id = ? AND pvpr.status = 'active'
           WHERE p.id = ? LIMIT 1`,
          { replacements: [it.variantId || null, it.productId], transaction }
        );
        if (!pr || pr.sell_paise === null) throw Errors.validation(`Unpriced product: ${it.productId}`);
        const qty = Math.max(1, Math.round(Number(it.quantity)));
        const unit = Number(pr.sell_paise);
        subtotal += unit * qty;
        resolved.push({ pr, qty, unit, gross: unit * qty, variantId: it.variantId || null, serialId: it.serialId || null });
      }

      const safeDisc = Math.max(0, Math.min(Math.round(Number(manualDiscountPaise) || 0), subtotal));
      let taxableTotal = 0; let cgstTotal = 0; let sgstTotal = 0; let taxTotal = 0; let grandTotal = 0;
      const finalLines = resolved.map((r) => {
        const d = subtotal > 0 ? Math.round((safeDisc * r.gross) / subtotal) : 0;
        const g = calculateLineGst({ grossPaise: r.gross, discountPaise: d, taxMode: r.pr.tax_mode, rateBps: taxRateBps, isInterState: false });
        taxableTotal += g.taxablePaise; cgstTotal += g.cgstPaise; sgstTotal += g.sgstPaise; taxTotal += g.taxPaise; grandTotal += g.lineTotalPaise;
        return { ...r, d, ...g };
      });

      const paidSum = payments.reduce((s, p) => s + Math.max(0, Math.round(Number(p.amountPaise) || 0)), 0);
      if (paidSum !== grandTotal) {
        throw Errors.validation(`Payment allocation (${paidSum}p) must match order grand total (${grandTotal}p).`);
      }

      const orderId = newId();
      const ref = await nextDocumentNumber("POS-ORD", transaction);
      await sequelize.query(
        `INSERT INTO orders
         (id, reference, idempotency_key, channel, customer_id, warehouse_id, pos_session_id,
          order_status, payment_status, fulfillment_status, refund_status, delivery_method,
          subtotal_paise, discount_paise, taxable_paise, cgst_paise, sgst_paise, igst_paise, tax_paise, grand_total_paise, currency, created_at, updated_at)
         VALUES (?, ?, ?, 'pos', ?, ?, ?, 'delivered', 'paid', 'fulfilled', 'none', 'store_pickup', ?, ?, ?, ?, ?, 0, ?, ?, 'INR', NOW(3), NOW(3))`,
        { replacements: [orderId, ref, idempotencyKey, customerId, warehouseId, posSessionId, subtotal, safeDisc, taxableTotal, cgstTotal, sgstTotal, taxTotal, grandTotal], transaction }
      );

      for (const fl of finalLines) {
        // Validate & allocate serial unit if supplied
        if (fl.serialId) {
          const [[ser]] = await sequelize.query("SELECT * FROM inventory_serials WHERE id = ? FOR UPDATE", { replacements: [fl.serialId], transaction });
          if (!ser || ser.device_status !== "in_stock" || ser.warehouse_id !== warehouseId) {
            throw Errors.conflict("Serial unit is not available in this warehouse.");
          }
          await sequelize.query("UPDATE inventory_serials SET device_status = 'sold', updated_at = NOW(3) WHERE id = ?", { replacements: [fl.serialId], transaction });
          await sequelize.query("INSERT INTO inventory_serial_events (id, serial_id, event_type, from_status, to_status, notes, actor_user_id, status, created_at, updated_at) VALUES (?, ?, 'sold', 'in_stock', 'sold', ?, ?, 'recorded', NOW(3), NOW(3))", { replacements: [newId(), fl.serialId, `POS ${ref}`, req.auth.user.id], transaction });
        }

        await postStockMovement(
          { idempotencyKey: `POS-SALE:${orderId}:${fl.pr.id}:${fl.variantId || "BASE"}`, movementType: "sales_issue", productId: fl.pr.id, variantId: fl.variantId, warehouseId, quantity: fl.qty, referenceType: "pos_order", referenceId: orderId, reason: `POS ${ref}`, actorUserId: req.auth.user.id },
          transaction
        );
        await sequelize.query(
          `INSERT INTO order_items (id, order_id, product_id, variant_id, serial_id, title_snapshot, sku_snapshot, quantity, fulfilled_qty, returned_qty, unit_price_paise, discount_paise, tax_mode, tax_rate_bps, cgst_paise, sgst_paise, igst_paise, line_total_paise, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, 0, ?, 'active', NOW(3), NOW(3))`,
          { replacements: [newId(), orderId, fl.pr.id, fl.variantId, fl.serialId, fl.pr.title, fl.pr.sku, fl.qty, fl.qty, fl.unit, fl.d, fl.pr.tax_mode, Math.round(Number(taxRateBps) || 0), fl.cgstPaise, fl.sgstPaise, fl.lineTotalPaise], transaction }
        );
      }

      for (const py of payments) {
        const amt = Math.round(Number(py.amountPaise) || 0);
        await sequelize.query(
          "INSERT INTO payments (id, order_id, method, amount_paise, provider, verification_status, status, confirmed_by, captured_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'pos', 'manual_confirmed', 'captured', ?, NOW(3), NOW(3), NOW(3))",
          { replacements: [newId(), orderId, py.method, amt, req.auth.user.id], transaction }
        );
        if (posSessionId && py.method === "cash") {
          await sequelize.query(
            "INSERT INTO pos_cash_movements (id, pos_session_id, movement_type, amount_paise, reference_id, reason, actor_user_id, status, created_at, updated_at) VALUES (?, ?, 'sale_cash', ?, ?, ?, ?, 'recorded', NOW(3), NOW(3))",
            { replacements: [newId(), posSessionId, amt, orderId, `POS ${ref}`, req.auth.user.id], transaction }
          );
        }
      }

      const invRef = await nextDocumentNumber("INV", transaction);
      await sequelize.query(
        "INSERT INTO commercial_documents (id, doc_type, reference, order_id, snapshot_json, is_draft_watermark, created_by, status, created_at, updated_at) VALUES (?, 'invoice', ?, ?, ?, 1, ?, 'issued', NOW(3), NOW(3))",
        { replacements: [newId(), invRef, orderId, JSON.stringify({ reference: ref, grandTotalPaise: grandTotal, amountInWords: paiseToWordsINR(grandTotal), taxPaise: taxTotal }), req.auth.user.id], transaction }
      );
      await emitAccountingEvent(transaction, { eventKey: `POS-SALE:${orderId}`, eventType: "sales.pos_completed", entityType: "order", entityId: orderId, payload: { ref, subtotal, safeDisc, taxTotal, grandTotal } });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "pos.sale_completed", entityType: "order", entityId: orderId, requestId: res.locals.requestId, after: { ref, invRef, grandTotal }, ipAddress: req.ip }, { transaction });
      return { duplicate: false, order: { id: orderId, reference: ref, invoiceReference: invRef, grandTotalPaise: grandTotal } };
    });

    return sendOk(res, out, { status: out.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

// ---- FULFILLMENT (releases reservation & issues physical stock ONCE!) ----
async function fulfillOrder(req, res, next) {
  try {
    const orderId = req.params.id;
    const { warehouseId, items = [], trackingRef = null } = req.body;
    const out = await withTransaction(async (transaction) => {
      const [[order]] = await sequelize.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", { replacements: [orderId], transaction });
      if (!order) throw Errors.notFound("Order not found.");
      const targetWh = warehouseId || order.warehouse_id;
      const fulRef = await nextDocumentNumber("FUL", transaction);
      const fulId = newId();
      await sequelize.query(
        "INSERT INTO fulfillments (id, reference, order_id, warehouse_id, fulfillment_type, tracking_ref, dispatched_at, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, 'ship', ?, NOW(3), 'dispatched', ?, NOW(3), NOW(3))",
        { replacements: [fulId, fulRef, orderId, targetWh, trackingRef, req.auth.user.id], transaction }
      );
      for (const it of items) {
        const [[oi]] = await sequelize.query("SELECT * FROM order_items WHERE id = ? AND order_id = ? FOR UPDATE", { replacements: [it.orderItemId, orderId], transaction });
        const qty = Math.round(Number(it.quantity) || 0);
        if (!oi || qty <= 0 || qty > Number(oi.quantity) - Number(oi.fulfilled_qty)) {
          throw Errors.conflict("Invalid fulfillment quantity.");
        }
        // Release active reservation item if present, then post physical sales_issue ONCE
        if (order.reservation_id) {
          await postStockMovement(
            { idempotencyKey: `FUL-REL:${fulId}:${oi.id}`, movementType: "release_reserve", productId: oi.product_id, variantId: oi.variant_id, warehouseId: targetWh, quantity: qty, referenceType: "fulfillment", referenceId: fulId, actorUserId: req.auth.user.id },
            transaction
          );
        }
        await postStockMovement(
          { idempotencyKey: `FUL-ISS:${fulId}:${oi.id}`, movementType: "sales_issue", productId: oi.product_id, variantId: oi.variant_id, warehouseId: targetWh, quantity: qty, referenceType: "fulfillment", referenceId: fulId, actorUserId: req.auth.user.id },
          transaction
        );
        await sequelize.query("INSERT INTO fulfillment_items (id, fulfillment_id, order_item_id, serial_id, quantity, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))", { replacements: [newId(), fulId, oi.id, it.serialId || null, qty], transaction });
        await sequelize.query("UPDATE order_items SET fulfilled_qty = fulfilled_qty + ?, updated_at = NOW(3) WHERE id = ?", { replacements: [qty, oi.id], transaction });
      }
      const [allOi] = await sequelize.query("SELECT quantity, fulfilled_qty FROM order_items WHERE order_id = ?", { replacements: [orderId], transaction });
      const allDone = allOi.every((r) => Number(r.fulfilled_qty) >= Number(r.quantity));
      await sequelize.query("UPDATE orders SET fulfillment_status = ?, order_status = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [allDone ? "fulfilled" : "partially_fulfilled", allDone ? "shipped" : "processing", orderId], transaction });
      return { id: fulId, reference: fulRef, fulfillmentStatus: allDone ? "fulfilled" : "partially_fulfilled" };
    });
    return sendOk(res, { fulfillment: out }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- DELIVERY ZONES ----
async function upsertDeliveryZone(req, res, next) {
  try {
    const b = req.body;
    if (!b.pincode || !b.city || !b.state) return next(Errors.validation("pincode, city, and state are required."));
    const [existing] = await sequelize.query("SELECT id FROM delivery_zones WHERE pincode = ?", { replacements: [String(b.pincode).trim()] });
    if (existing.length > 0) {
      await sequelize.query(
        "UPDATE delivery_zones SET city=?, state=?, serviceable=?, delivery_charge_paise=?, min_order_paise=?, free_delivery_threshold_paise=?, installation_available=?, updated_at=NOW(3) WHERE id=?",
        { replacements: [b.city, b.state, b.serviceable === false ? 0 : 1, b.deliveryChargePaise ?? null, b.minOrderPaise || 0, b.freeDeliveryThresholdPaise ?? null, b.installationAvailable ? 1 : 0, existing[0].id] }
      );
      return sendOk(res, { updated: true, pincode: b.pincode });
    }
    const id = newId();
    await sequelize.query(
      "INSERT INTO delivery_zones (id, pincode, city, state, serviceable, delivery_charge_paise, min_order_paise, free_delivery_threshold_paise, installation_available, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))",
      { replacements: [id, String(b.pincode).trim(), b.city, b.state, b.serviceable === false ? 0 : 1, b.deliveryChargePaise ?? null, b.minOrderPaise || 0, b.freeDeliveryThresholdPaise ?? null, b.installationAvailable ? 1 : 0] }
    );
    return sendOk(res, { id, pincode: b.pincode }, { status: 201 });
  } catch (err) { return next(err); }
}

async function checkPincodePublic(req, res, next) {
  try {
    const [[dz]] = await sequelize.query("SELECT pincode, city, state, serviceable, delivery_charge_paise, free_delivery_threshold_paise, installation_available FROM delivery_zones WHERE pincode = ? AND status = 'active' LIMIT 1", { replacements: [String(req.params.pincode).trim()] });
    if (!dz) return sendOk(res, { serviceable: false, status: "unconfigured" });
    return sendOk(res, { serviceable: Boolean(dz.serviceable), zone: dz });
  } catch (err) { return next(err); }
}

// ---- RETURNS & CONTROLLED REFUNDS ----
async function createReturn(req, res, next) {
  try {
    const { orderId, returnType = "return", reason, items = [] } = req.body;
    if (!orderId || !reason || !items.length) return next(Errors.validation("orderId, reason, and items are required."));
    const out = await withTransaction(async (transaction) => {
      const [[order]] = await sequelize.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", { replacements: [orderId], transaction });
      if (!order) throw Errors.notFound("Order not found.");
      const ref = await nextDocumentNumber("RET", transaction);
      const retId = newId();
      await sequelize.query(
        "INSERT INTO returns (id, reference, order_id, customer_id, return_type, reason, inspection_status, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', 'requested', NOW(3), NOW(3))",
        { replacements: [retId, ref, orderId, order.customer_id, returnType, reason], transaction }
      );
      for (const it of items) {
        const [[oi]] = await sequelize.query("SELECT * FROM order_items WHERE id = ? AND order_id = ? FOR UPDATE", { replacements: [it.orderItemId, orderId], transaction });
        const qty = Math.round(Number(it.quantity) || 0);
        if (!oi || qty <= 0 || qty > Number(oi.fulfilled_qty) - Number(oi.returned_qty)) {
          throw Errors.conflict("Excess return prevented: exceeds delivered returnable quantity.");
        }
        await sequelize.query(
          "INSERT INTO return_items (id, return_id, order_item_id, serial_id, quantity, condition_status, unit_refund_paise, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'quality_hold', ?, 'active', NOW(3), NOW(3))",
          { replacements: [newId(), retId, oi.id, it.serialId || oi.serial_id || null, qty, Math.round(Number(oi.line_total_paise) / Number(oi.quantity))], transaction }
        );
        await sequelize.query("UPDATE order_items SET returned_qty = returned_qty + ?, updated_at = NOW(3) WHERE id = ?", { replacements: [qty, oi.id], transaction });
        // Returned items ALWAYS enter quality_hold first (never straight to sellable!)
        if (order.warehouse_id) {
          await postStockMovement(
            { idempotencyKey: `RET-QH:${retId}:${oi.id}`, movementType: "quality_hold", productId: oi.product_id, variantId: oi.variant_id, warehouseId: order.warehouse_id, quantity: qty, referenceType: "return", referenceId: retId, reason: "Returned awaiting inspection", actorUserId: req.auth?.user?.id || null },
            transaction
          );
        }
      }
      await emitAccountingEvent(transaction, { eventKey: `RET:${retId}`, eventType: "sales.return_requested", entityType: "return", entityId: retId, payload: { orderId, ref } });
      return { id: retId, reference: ref, status: "requested" };
    });
    return sendOk(res, { returnRequest: out }, { status: 201 });
  } catch (err) { return next(err); }
}

async function createRefund(req, res, next) {
  try {
    const { orderId, returnId = null, amountPaise, method = "manual", idempotencyKey } = req.body;
    if (!orderId || !amountPaise || !idempotencyKey) return next(Errors.validation("orderId, amountPaise, and idempotencyKey are required."));
    const out = await withTransaction(async (transaction) => {
      const [dup] = await sequelize.query("SELECT * FROM refunds WHERE idempotency_key = ? LIMIT 1", { replacements: [idempotencyKey], transaction });
      if (dup.length > 0) return { duplicate: true, refund: dup[0] };

      const [[order]] = await sequelize.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", { replacements: [orderId], transaction });
      if (!order) throw Errors.notFound("Order not found.");
      const [[paid]] = await sequelize.query("SELECT COALESCE(SUM(amount_paise), 0) AS s FROM payments WHERE order_id = ? AND status = 'captured'", { replacements: [orderId], transaction });
      const [[prevRef]] = await sequelize.query("SELECT COALESCE(SUM(amount_paise), 0) AS s FROM refunds WHERE order_id = ? AND status IN ('approved','processing','completed','requested')", { replacements: [orderId], transaction });
      const eligible = Number(paid.s) - Number(prevRef.s);
      const reqAmt = Math.round(Number(amountPaise));
      if (reqAmt <= 0 || reqAmt > eligible) {
        throw Errors.conflict(`Refund exceeds eligible paid balance (eligible: ${eligible}p, requested: ${reqAmt}p).`);
      }

      const ref = await nextDocumentNumber("RFD", transaction);
      const id = newId();
      await sequelize.query(
        "INSERT INTO refunds (id, reference, idempotency_key, order_id, return_id, amount_paise, method, approved_by, processed_at, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3), 'completed', NOW(3), NOW(3))",
        { replacements: [id, ref, idempotencyKey, orderId, returnId, reqAmt, method, req.auth.user.id], transaction }
      );
      const totalAfter = Number(prevRef.s) + reqAmt;
      await sequelize.query("UPDATE orders SET refund_status = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [totalAfter >= Number(paid.s) ? "refunded" : "partially_refunded", orderId], transaction });
      await emitAccountingEvent(transaction, { eventKey: `REFUND:${id}`, eventType: "sales.refund_completed", entityType: "refund", entityId: id, payload: { orderId, ref, amountPaise: reqAmt } });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "refund.completed", entityType: "refund", entityId: id, requestId: res.locals.requestId, after: { ref, amountPaise: reqAmt }, ipAddress: req.ip }, { transaction });
      return { duplicate: false, refund: { id, reference: ref, amountPaise: reqAmt, status: "completed" } };
    });
    return sendOk(res, out, { status: out.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

// ---- B2B QUOTATIONS & PC BUILDER ----
async function savePcBuild(req, res, next) {
  try {
    const { name = "Custom PC Build", buildMode = "custom", budgetPaise = null, slots = {}, compatStatus = "unknown", estimatedPowerW = null } = req.body;
    const shareCode = `PC-${generateOpaqueToken(6).toUpperCase()}`;
    const id = newId();
    await sequelize.query(
      "INSERT INTO pc_builds (id, share_code, user_id, name, build_mode, budget_paise, slots_json, compat_status, estimated_power_w, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))",
      { replacements: [id, shareCode, req.auth?.user?.id || null, name, buildMode, budgetPaise, JSON.stringify(slots), compatStatus, estimatedPowerW] }
    );
    return sendOk(res, { build: { id, shareCode, name, compatStatus } }, { status: 201 });
  } catch (err) { return next(err); }
}

async function createQuotation(req, res, next) {
  try {
    const { customerId, quoteType = "b2b", pcBuildId = null, items = [], discountPaise = 0, notes = null } = req.body;
    if (!customerId || !items.length) return next(Errors.validation("customerId and items are required."));
    const created = await withTransaction(async (transaction) => {
      const ref = await nextDocumentNumber("QT", transaction);
      const id = newId();
      let subtotal = 0;
      const lines = items.map((it) => {
        const q = Math.max(1, Math.round(Number(it.quantity) || 1));
        const u = Math.max(0, Math.round(Number(it.unitPricePaise) || 0));
        subtotal += q * u;
        return { productId: it.productId, variantId: it.variantId || null, slotKey: it.slotKey || null, q, u, lineTotal: q * u };
      });
      const safeDisc = Math.max(0, Math.min(Math.round(Number(discountPaise) || 0), subtotal));
      const grand = subtotal - safeDisc;
      await sequelize.query(
        "INSERT INTO quotations (id, reference, quote_type, customer_id, pc_build_id, revision_num, subtotal_paise, discount_paise, tax_paise, grand_total_paise, notes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?, 0, ?, ?, 'draft', NOW(3), NOW(3))",
        { replacements: [id, ref, quoteType, customerId, pcBuildId, subtotal, safeDisc, grand, notes], transaction }
      );
      for (const ln of lines) {
        await sequelize.query(
          "INSERT INTO quotation_items (id, quotation_id, product_id, variant_id, slot_key, quantity, unit_price_paise, discount_paise, line_total_paise, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'active', NOW(3), NOW(3))",
          { replacements: [newId(), id, ln.productId, ln.variantId, ln.slotKey, ln.q, ln.u, ln.lineTotal], transaction }
        );
      }
      return { id, reference: ref, grandTotalPaise: grand, status: "draft" };
    });
    return sendOk(res, { quotation: created }, { status: 201 });
  } catch (err) { return next(err); }
}

async function convertQuotationToOrder(req, res, next) {
  try {
    const { warehouseId } = req.body;
    const out = await withTransaction(async (transaction) => {
      const [[qt]] = await sequelize.query("SELECT * FROM quotations WHERE id = ? FOR UPDATE", { replacements: [req.params.id], transaction });
      if (!qt) throw Errors.notFound("Quotation not found.");
      if (qt.converted_order_id) throw Errors.conflict("Quotation already converted.");
      const [items] = await sequelize.query("SELECT * FROM quotation_items WHERE quotation_id = ?", { replacements: [qt.id], transaction });
      const ordId = newId();
      const ordRef = await nextDocumentNumber("B2B", transaction);
      await sequelize.query(
        `INSERT INTO orders (id, reference, channel, customer_id, warehouse_id, order_status, payment_status, fulfillment_status, refund_status, delivery_method, subtotal_paise, discount_paise, taxable_paise, grand_total_paise, currency, created_at, updated_at)
         VALUES (?, ?, 'quotation', ?, ?, 'confirmed', 'unpaid', 'unfulfilled', 'none', 'standard', ?, ?, ?, ?, 'INR', NOW(3), NOW(3))`,
        { replacements: [ordId, ordRef, qt.customer_id, warehouseId || null, qt.subtotal_paise, qt.discount_paise, qt.grand_total_paise, qt.grand_total_paise], transaction }
      );
      for (const it of items) {
        const [[prod]] = await sequelize.query("SELECT title, sku FROM products WHERE id = ?", { replacements: [it.product_id], transaction });
        await sequelize.query(
          "INSERT INTO order_items (id, order_id, product_id, variant_id, title_snapshot, sku_snapshot, quantity, fulfilled_qty, returned_qty, unit_price_paise, discount_paise, tax_mode, tax_rate_bps, line_total_paise, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, 'unconfigured', 0, ?, 'active', NOW(3), NOW(3))",
          { replacements: [newId(), ordId, it.product_id, it.variant_id, prod?.title || "Item", prod?.sku || "SKU", it.quantity, it.unit_price_paise, it.discount_paise, it.line_total_paise], transaction }
        );
      }
      await sequelize.query("UPDATE quotations SET status = 'converted', converted_order_id = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [ordId, qt.id], transaction });
      return { quotationId: qt.id, orderId: ordId, orderReference: ordRef };
    });
    return sendOk(res, out, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- SALES DASHBOARD & LIVE REPORTS ----
async function getSalesSummary(_req, res, next) {
  try {
    const [[totals]] = await sequelize.query(
      `SELECT COUNT(*) AS totalOrders,
              COALESCE(SUM(CASE WHEN order_status != 'cancelled' THEN grand_total_paise ELSE 0 END), 0) AS netSalesPaise,
              COALESCE(SUM(CASE WHEN order_status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelledOrders
       FROM orders`
    );
    const [[refundTot]] = await sequelize.query("SELECT COALESCE(SUM(amount_paise), 0) AS totalRefundsPaise FROM refunds WHERE status = 'completed'");
    const [[outboxCnt]] = await sequelize.query("SELECT COUNT(*) AS pendingOutbox FROM accounting_event_outbox WHERE status = 'pending'");
    return sendOk(res, { summary: { ...totals, totalRefundsPaise: refundTot.totalRefundsPaise, pendingOutbox: outboxCnt.pendingOutbox } });
  } catch (err) { return next(err); }
}

async function listCommercialDocuments(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT id, doc_type, reference, order_id, quotation_id, is_draft_watermark, status, created_at FROM commercial_documents ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { documents: rows });
  } catch (err) { return next(err); }
}

module.exports = {
  openPosSession,
  closePosSession,
  completePosSale,
  fulfillOrder,
  upsertDeliveryZone,
  checkPincodePublic,
  createReturn,
  createRefund,
  savePcBuild,
  createQuotation,
  convertQuotationToOrder,
  getSalesSummary,
  listCommercialDocuments,
};
