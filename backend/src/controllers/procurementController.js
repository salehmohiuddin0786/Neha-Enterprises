const { withTransaction, sequelize } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { postStockMovement } = require("../services/inventoryLedgerService");
const { nextDocumentNumber } = require("../services/documentNumberService");
const { recordAudit } = require("../services/auditService");

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const PO_TRANSITIONS = {
  draft: ["pending_approval", "approved", "cancelled"],
  pending_approval: ["approved", "cancelled"],
  approved: ["ordered", "partially_received", "fully_received", "cancelled"],
  ordered: ["partially_received", "fully_received", "cancelled"],
  partially_received: ["fully_received", "closed"],
  fully_received: ["closed"],
  closed: [],
  cancelled: [],
};

// ---- SUPPLIERS ----
async function listSuppliers(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM suppliers WHERE status != 'archived' ORDER BY display_name ASC");
    return sendOk(res, { suppliers: rows });
  } catch (err) { return next(err); }
}

async function createSupplier(req, res, next) {
  try {
    const { code, legalName, displayName, contactPerson, mobile, email, gstin, pan, paymentTerms, creditLimitPaise } = req.body;
    if (!code || !legalName || !displayName) return next(Errors.validation("code, legalName, and displayName are required."));
    if (gstin && !GSTIN_RE.test(String(gstin).trim().toUpperCase())) {
      return next(Errors.validation("Invalid Indian GSTIN format."));
    }
    const id = newId();
    await withTransaction(async (transaction) => {
      await sequelize.query(
        `INSERT INTO suppliers (id, code, legal_name, display_name, contact_person, mobile, email, gstin, pan, payment_terms, credit_limit_paise, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
        {
          replacements: [
            id, String(code).trim().toUpperCase(), legalName.trim(), displayName.trim(),
            contactPerson || null, mobile || null, email || null,
            gstin ? String(gstin).trim().toUpperCase() : null, pan || null,
            paymentTerms || null, creditLimitPaise ?? null,
          ],
          transaction,
        }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "supplier.created", entityType: "supplier", entityId: id, requestId: res.locals.requestId, after: { code, displayName }, ipAddress: req.ip }, { transaction });
    });
    const [[row]] = await sequelize.query("SELECT * FROM suppliers WHERE id = ?", { replacements: [id] });
    return sendOk(res, { supplier: row }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- PURCHASE ORDERS ----
async function listPurchaseOrders(_req, res, next) {
  try {
    const [rows] = await sequelize.query(
      `SELECT po.*, s.display_name AS supplier_name, w.name AS warehouse_name
       FROM purchase_orders po
       JOIN suppliers s ON s.id = po.supplier_id
       JOIN warehouses w ON w.id = po.warehouse_id
       ORDER BY po.created_at DESC LIMIT 100`
    );
    return sendOk(res, { purchaseOrders: rows });
  } catch (err) { return next(err); }
}

async function createPurchaseOrder(req, res, next) {
  try {
    const { supplierId, warehouseId, purchaseDate, expectedDate = null, items = [], taxPaise = 0, freightPaise = 0, paymentTerms = null } = req.body;
    if (!supplierId || !warehouseId || !items.length) {
      return next(Errors.validation("supplierId, warehouseId, and at least one line item are required."));
    }
    const created = await withTransaction(async (transaction) => {
      const reference = await nextDocumentNumber("PO", transaction);
      const id = newId();
      let subtotal = 0;
      const normalized = items.map((it) => {
        const qty = Math.max(1, Math.round(Number(it.orderedQty)));
        const unit = Math.max(0, Math.round(Number(it.unitCostPaise)));
        const disc = Math.max(0, Math.round(Number(it.lineDiscountPaise) || 0));
        const lineTotal = qty * unit - disc;
        subtotal += lineTotal;
        return { productId: it.productId, variantId: it.variantId || null, qty, unit, disc, lineTotal };
      });
      const grand = subtotal + Math.round(Number(taxPaise) || 0) + Math.round(Number(freightPaise) || 0);
      await sequelize.query(
        `INSERT INTO purchase_orders (id, reference, supplier_id, warehouse_id, purchase_date, expected_date, subtotal_paise, discount_paise, tax_paise, freight_paise, other_charges_paise, grand_total_paise, payment_terms, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?, 'draft', ?, NOW(3), NOW(3))`,
        { replacements: [id, reference, supplierId, warehouseId, purchaseDate || new Date().toISOString().slice(0, 10), expectedDate, subtotal, Math.round(Number(taxPaise) || 0), Math.round(Number(freightPaise) || 0), grand, paymentTerms, req.auth.user.id], transaction }
      );
      const lineRows = [];
      for (const ln of normalized) {
        const lineId = newId();
        await sequelize.query(
          `INSERT INTO purchase_order_items (id, purchase_order_id, product_id, variant_id, ordered_qty, received_qty, unit_cost_paise, line_discount_paise, line_total_paise, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 'open', NOW(3), NOW(3))`,
          { replacements: [lineId, id, ln.productId, ln.variantId, ln.qty, ln.unit, ln.disc, ln.lineTotal], transaction }
        );
        lineRows.push({ id: lineId, ...ln });
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "po.created", entityType: "purchase_order", entityId: id, requestId: res.locals.requestId, after: { reference, grandTotalPaise: grand }, ipAddress: req.ip }, { transaction });
      return { id, reference, status: "draft", subtotalPaise: subtotal, grandTotalPaise: grand, items: lineRows };
    });
    return sendOk(res, { purchaseOrder: created }, { status: 201 });
  } catch (err) { return next(err); }
}

async function approvePurchaseOrder(req, res, next) {
  try {
    const poId = req.params.id;
    await withTransaction(async (transaction) => {
      const [[po]] = await sequelize.query("SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE", { replacements: [poId], transaction });
      if (!po) throw Errors.notFound("Purchase order not found.");
      if (!PO_TRANSITIONS[po.status]?.includes("approved")) {
        throw Errors.conflict(`Invalid PO transition: cannot approve from '${po.status}'.`);
      }
      await sequelize.query("UPDATE purchase_orders SET status = 'approved', approved_by = ?, approved_at = NOW(3), updated_at = NOW(3) WHERE id = ?", { replacements: [req.auth.user.id, poId], transaction });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "po.approved", entityType: "purchase_order", entityId: poId, requestId: res.locals.requestId, before: { status: po.status }, after: { status: "approved" }, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { approved: true, id: poId });
  } catch (err) { return next(err); }
}

// ---- GOODS RECEIPT POSTING (Atomic, Idempotent, Partial + Over-receipt guarded) ----
async function postGoodsReceipt(req, res, next) {
  try {
    const { purchaseOrderId, supplierInvoiceRef = null, receiptDate = null, idempotencyKey = null, items = [] } = req.body;
    if (!purchaseOrderId || !items.length) {
      return next(Errors.validation("purchaseOrderId and items are required."));
    }
    const grnOut = await withTransaction(async (transaction) => {
      if (idempotencyKey) {
        const [dup] = await sequelize.query("SELECT * FROM goods_receipts WHERE idempotency_key = ? LIMIT 1", { replacements: [idempotencyKey], transaction });
        if (dup.length > 0) return { duplicate: true, goodsReceipt: dup[0] };
      }

      const [[po]] = await sequelize.query("SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE", { replacements: [purchaseOrderId], transaction });
      if (!po) throw Errors.notFound("Purchase order not found.");
      if (!["approved", "ordered", "partially_received"].includes(po.status)) {
        throw Errors.conflict(`Only approved/ordered/partially_received POs can receive goods (current: '${po.status}').`);
      }

      const reference = await nextDocumentNumber("GRN", transaction);
      const grnId = newId();
      await sequelize.query(
        `INSERT INTO goods_receipts (id, reference, idempotency_key, purchase_order_id, supplier_id, warehouse_id, supplier_invoice_ref, receipt_date, approved_by, posted_at, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3), 'posted', ?, NOW(3), NOW(3))`,
        { replacements: [grnId, reference, idempotencyKey, po.id, po.supplier_id, po.warehouse_id, supplierInvoiceRef, receiptDate || new Date().toISOString().slice(0, 10), req.auth.user.id, req.auth.user.id], transaction }
      );

      for (const it of items) {
        const [[poLine]] = await sequelize.query("SELECT * FROM purchase_order_items WHERE id = ? AND purchase_order_id = ? FOR UPDATE", { replacements: [it.poItemId, po.id], transaction });
        if (!poLine) throw Errors.validation(`Invalid PO item: ${it.poItemId}`);
        const recvQty = Math.round(Number(it.acceptedQty ?? it.receivedQty ?? 0));
        const remaining = Number(poLine.ordered_qty) - Number(poLine.received_qty);
        if (recvQty <= 0 || recvQty > remaining) {
          throw Errors.conflict(`Over-receipt prevented: ordered remaining=${remaining}, attempted=${recvQty}.`);
        }

        const grnItemId = newId();
        await sequelize.query(
          `INSERT INTO goods_receipt_items (id, goods_receipt_id, po_item_id, product_id, variant_id, received_qty, accepted_qty, rejected_qty, damaged_qty, unit_cost_paise, requires_inspection, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'posted', NOW(3), NOW(3))`,
          { replacements: [grnItemId, grnId, poLine.id, poLine.product_id, poLine.variant_id, recvQty, recvQty, Number(it.rejectedQty) || 0, Number(it.damagedQty) || 0, poLine.unit_cost_paise, it.requiresInspection ? 1 : 0], transaction }
        );

        await postStockMovement(
          {
            idempotencyKey: `GRN:${grnId}:${grnItemId}`,
            movementType: it.requiresInspection ? "quality_hold" : "purchase_receipt",
            productId: poLine.product_id, variantId: poLine.variant_id, warehouseId: po.warehouse_id,
            quantity: recvQty,
            unitCostPaise: poLine.unit_cost_paise,
            referenceType: "goods_receipt", referenceId: grnId,
            reason: `GRN ${reference}`,
            actorUserId: req.auth.user.id,
            emitOutboxEvent: { eventType: "inventory.purchase_receipt", payload: { poId: po.id, grnRef: reference, supplierId: po.supplier_id } },
          },
          transaction
        );

        await sequelize.query(
          `INSERT INTO inventory_cost_layers (id, product_id, variant_id, warehouse_id, source_type, source_id, received_qty, remaining_qty, unit_cost_paise, landed_cost_paise, received_at, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'goods_receipt', ?, ?, ?, ?, 0, NOW(3), 'open', NOW(3), NOW(3))`,
          { replacements: [newId(), poLine.product_id, poLine.variant_id, po.warehouse_id, grnId, recvQty, recvQty, poLine.unit_cost_paise], transaction }
        );

        const newRecv = Number(poLine.received_qty) + recvQty;
        await sequelize.query(
          "UPDATE purchase_order_items SET received_qty = ?, status = ?, updated_at = NOW(3) WHERE id = ?",
          { replacements: [newRecv, newRecv >= Number(poLine.ordered_qty) ? "received" : "partially_received", poLine.id], transaction }
        );
      }

      const [poItems] = await sequelize.query("SELECT ordered_qty, received_qty FROM purchase_order_items WHERE purchase_order_id = ?", { replacements: [po.id], transaction });
      const allDone = poItems.every((l) => Number(l.received_qty) >= Number(l.ordered_qty));
      const newPoStatus = allDone ? "fully_received" : "partially_received";
      await sequelize.query("UPDATE purchase_orders SET status = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [newPoStatus, po.id], transaction });

      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "grn.posted", entityType: "goods_receipt", entityId: grnId, requestId: res.locals.requestId, after: { reference, poStatus: newPoStatus }, ipAddress: req.ip }, { transaction });
      return { duplicate: false, goodsReceipt: { id: grnId, reference, poStatus: newPoStatus } };
    });
    return sendOk(res, grnOut, { status: grnOut.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

// ---- PURCHASE RETURNS ----
async function postPurchaseReturn(req, res, next) {
  try {
    const { goodsReceiptId, reason, creditNoteRef = null, items = [] } = req.body;
    if (!goodsReceiptId || !reason || !items.length) {
      return next(Errors.validation("goodsReceiptId, reason, and items are required."));
    }
    const created = await withTransaction(async (transaction) => {
      const [[grn]] = await sequelize.query("SELECT * FROM goods_receipts WHERE id = ? FOR UPDATE", { replacements: [goodsReceiptId], transaction });
      if (!grn || grn.status !== "posted") throw Errors.notFound("Posted goods receipt not found.");

      const reference = await nextDocumentNumber("PR", transaction);
      const prId = newId();
      let total = 0;
      const lineData = [];

      for (const it of items) {
        const qty = Math.round(Number(it.quantity));
        const [[grnItem]] = await sequelize.query(
          "SELECT * FROM goods_receipt_items WHERE goods_receipt_id = ? AND product_id = ? LIMIT 1",
          { replacements: [grn.id, it.productId], transaction }
        );
        if (!grnItem || qty <= 0 || qty > Number(grnItem.accepted_qty)) {
          throw Errors.conflict("Cannot return more than eligible received quantity.");
        }
        const cost = Number(grnItem.unit_cost_paise);
        total += qty * cost;
        lineData.push({ productId: it.productId, variantId: grnItem.variant_id, qty, cost });
      }

      await sequelize.query(
        `INSERT INTO purchase_returns (id, reference, goods_receipt_id, supplier_id, warehouse_id, reason, credit_note_ref, total_paise, status, approved_by, posted_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'dispatched', ?, NOW(3), NOW(3), NOW(3))`,
        { replacements: [prId, reference, grn.id, grn.supplier_id, grn.warehouse_id, reason, creditNoteRef, total, req.auth.user.id], transaction }
      );
      for (const ln of lineData) {
        await sequelize.query(
          `INSERT INTO purchase_return_items (id, purchase_return_id, product_id, variant_id, quantity, unit_cost_paise, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
          { replacements: [newId(), prId, ln.productId, ln.variantId, ln.qty, ln.cost], transaction }
        );
        await postStockMovement(
          {
            idempotencyKey: `PR:${prId}:${ln.productId}:${ln.variantId || "BASE"}`,
            movementType: "purchase_return",
            productId: ln.productId, variantId: ln.variantId, warehouseId: grn.warehouse_id,
            quantity: ln.qty, unitCostPaise: ln.cost,
            referenceType: "purchase_return", referenceId: prId,
            reason, actorUserId: req.auth.user.id,
            emitOutboxEvent: { eventType: "inventory.purchase_return", payload: { grnId: grn.id, supplierId: grn.supplier_id } },
          },
          transaction
        );
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "purchase_return.posted", entityType: "purchase_return", entityId: prId, requestId: res.locals.requestId, after: { reference, totalPaise: total }, ipAddress: req.ip }, { transaction });
      return { id: prId, reference, totalPaise: total, status: "dispatched" };
    });
    return sendOk(res, { purchaseReturn: created }, { status: 201 });
  } catch (err) { return next(err); }
}

module.exports = {
  listSuppliers,
  createSupplier,
  listPurchaseOrders,
  createPurchaseOrder,
  approvePurchaseOrder,
  postGoodsReceipt,
  postPurchaseReturn,
};
