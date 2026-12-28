const { withTransaction, sequelize } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId, hashToken, generateOpaqueToken } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { nextDocumentNumber } = require("../services/documentNumberService");
const { postStockMovement, makeBalanceKey } = require("../services/inventoryLedgerService");
const { calculateLineGst } = require("../services/gstTaxService");
const {
  canTransitionOrder,
  verifyWebhookHmac,
  emitAccountingEvent,
  queueNotification,
  evaluateCoupon,
} = require("../services/orderEngineService");
const { recordAudit } = require("../services/auditService");

const GUEST_CART_COOKIE = "neha_guest_cart";

// Server-authoritative cart calculation (NEVER trusts client-supplied price/tax/discount/totals!)
async function computeCartSnapshot(cartId, { taxRateBps = 0, isInterState = false, pincode = null } = {}) {
  const [[cart]] = await sequelize.query("SELECT * FROM carts WHERE id = ?", { replacements: [cartId] });
  if (!cart) return null;

  const [items] = await sequelize.query(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity, ci.pc_build_id,
            p.title, p.sku, p.slug, p.status AS product_status,
            pv.name AS variant_name, pv.sku AS variant_sku, pv.status AS variant_status,
            COALESCE(pvpr.selling_price_paise, bpr.selling_price_paise) AS unit_price_paise,
            COALESCE(pvpr.promo_price_paise, bpr.promo_price_paise) AS promo_price_paise,
            COALESCE(pvpr.tax_mode, bpr.tax_mode, 'unconfigured') AS tax_mode
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     LEFT JOIN product_variants pv ON pv.id = ci.variant_id
     LEFT JOIN product_prices bpr ON bpr.product_id = p.id AND bpr.variant_id IS NULL AND bpr.status = 'active'
     LEFT JOIN product_prices pvpr ON pvpr.product_id = p.id AND pvpr.variant_id = pv.id AND pvpr.status = 'active'
     WHERE ci.cart_id = ? AND ci.status = 'active'`,
    { replacements: [cartId] }
  );

  let subtotalPaise = 0;
  const lines = [];
  const warnings = [];
  for (const it of items) {
    if (it.product_status !== "active" || it.unit_price_paise === null) {
      warnings.push({ itemId: it.id, reason: "Product unavailable or missing authoritative price." });
      continue;
    }
    const unit = Number(it.promo_price_paise ?? it.unit_price_paise);
    const gross = unit * Number(it.quantity);
    subtotalPaise += gross;
    lines.push({
      id: it.id,
      productId: it.product_id,
      variantId: it.variant_id,
      title: it.title,
      sku: it.variant_sku || it.sku,
      slug: it.slug,
      variantName: it.variant_name,
      quantity: Number(it.quantity),
      unitPricePaise: unit,
      taxMode: it.tax_mode,
      grossPaise: gross,
    });
  }

  let discountPaise = 0;
  let freeDelivery = false;
  let couponMessage = null;
  if (cart.coupon_code) {
    const [[offer]] = await sequelize.query("SELECT * FROM offers_coupons WHERE code = ? LIMIT 1", { replacements: [cart.coupon_code] });
    const evalRes = evaluateCoupon(offer, subtotalPaise);
    if (evalRes.valid) {
      discountPaise = evalRes.discountPaise;
      freeDelivery = Boolean(evalRes.freeDelivery);
    } else {
      couponMessage = evalRes.reason;
    }
  }

  let deliveryChargePaise = null;
  if (pincode) {
    const [[dz]] = await sequelize.query("SELECT * FROM delivery_zones WHERE pincode = ? AND status = 'active' LIMIT 1", { replacements: [String(pincode).trim()] });
    if (dz && dz.serviceable) {
      if (freeDelivery || (dz.free_delivery_threshold_paise !== null && subtotalPaise >= Number(dz.free_delivery_threshold_paise))) {
        deliveryChargePaise = 0;
      } else {
        deliveryChargePaise = dz.delivery_charge_paise !== null ? Number(dz.delivery_charge_paise) : null;
      }
    }
  }

  let taxablePaise = 0; let cgstPaise = 0; let sgstPaise = 0; let igstPaise = 0; let taxPaise = 0; let itemsTotalPaise = 0;
  const enrichedLines = lines.map((ln) => {
    const allocDisc = subtotalPaise > 0 ? Math.round((discountPaise * ln.grossPaise) / subtotalPaise) : 0;
    const gst = calculateLineGst({ grossPaise: ln.grossPaise, discountPaise: allocDisc, taxMode: ln.taxMode, rateBps: taxRateBps, isInterState });
    taxablePaise += gst.taxablePaise; cgstPaise += gst.cgstPaise; sgstPaise += gst.sgstPaise; igstPaise += gst.igstPaise; taxPaise += gst.taxPaise; itemsTotalPaise += gst.lineTotalPaise;
    return { ...ln, discountPaise: allocDisc, ...gst };
  });

  const grandTotalPaise = itemsTotalPaise + (deliveryChargePaise || 0);
  return {
    cartId: cart.id,
    couponCode: cart.coupon_code,
    couponMessage,
    items: enrichedLines,
    warnings,
    subtotalPaise,
    discountPaise,
    deliveryChargePaise,
    taxablePaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    taxPaise,
    grandTotalPaise,
  };
}

// ---- CUSTOMERS & ADDRESSES ----
async function listCustomers(req, res, next) {
  try {
    const q = String(req.query.q || "").trim();
    const canPii = req.auth.access.sensitiveFlags.canViewFullCustomerPII || req.auth.access.roles.includes("super-admin");
    const clauses = ["status != 'archived'"];
    const repl = [];
    if (q) {
      clauses.push("(full_name LIKE ? OR mobile LIKE ? OR email LIKE ? OR customer_number LIKE ?)");
      repl.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    const [rows] = await sequelize.query(`SELECT * FROM customers WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC LIMIT 100`, { replacements: repl });
    return sendOk(res, {
      customers: rows.map((r) => ({
        ...r,
        mobile: canPii ? r.mobile : (r.mobile ? "XXXXXX" + r.mobile.slice(-4) : null),
        email: canPii ? r.email : (r.email ? "[MASKED]" : null),
      })),
    });
  } catch (err) { return next(err); }
}

async function createCustomer(req, res, next) {
  try {
    const { fullName, customerType = "retail", businessName = null, mobile = null, email = null, gstin = null, notes = null } = req.body;
    if (!fullName) return next(Errors.validation("fullName is required."));
    if (mobile || email) {
      const orCl = [];
      const rp = [];
      if (mobile) { orCl.push("mobile = ?"); rp.push(mobile); }
      if (email) { orCl.push("email = ?"); rp.push(email.toLowerCase()); }
      const [dup] = await sequelize.query(`SELECT id FROM customers WHERE status != 'archived' AND (${orCl.join(" OR ")}) LIMIT 1`, { replacements: rp });
      if (dup.length > 0) return next(Errors.conflict("A customer with this mobile or email already exists."));
    }
    const created = await withTransaction(async (transaction) => {
      const num = await nextDocumentNumber("CUST", transaction);
      const id = newId();
      await sequelize.query(
        `INSERT INTO customers (id, customer_number, customer_type, full_name, business_name, mobile, email, gstin, credit_limit_paise, credit_approved, notes, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'active', NOW(3), NOW(3))`,
        { replacements: [id, num, customerType, fullName.trim(), businessName, mobile, email ? email.toLowerCase() : null, gstin ? gstin.toUpperCase() : null, notes], transaction }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "customer.created", entityType: "customer", entityId: id, requestId: res.locals.requestId, after: { num, customerType }, ipAddress: req.ip }, { transaction });
      const [[row]] = await sequelize.query("SELECT * FROM customers WHERE id = ?", { replacements: [id], transaction });
      return row;
    });
    return sendOk(res, { customer: created }, { status: 201 });
  } catch (err) { return next(err); }
}

async function ensureCustomerForUser(user, transaction) {
  const [rows] = await sequelize.query("SELECT * FROM customers WHERE user_id = ? LIMIT 1", { replacements: [user.id], transaction });
  if (rows.length > 0) return rows[0];
  const id = newId();
  const num = await nextDocumentNumber("CUST", transaction);
  await sequelize.query(
    `INSERT INTO customers (id, customer_number, user_id, customer_type, full_name, mobile, email, credit_limit_paise, credit_approved, status, created_at, updated_at)
     VALUES (?, ?, ?, 'retail', ?, ?, ?, 0, 0, 'active', NOW(3), NOW(3))`,
    { replacements: [id, num, user.id, user.fullName, user.mobile || null, user.email || null], transaction }
  );
  const [[created]] = await sequelize.query("SELECT * FROM customers WHERE id = ?", { replacements: [id], transaction });
  return created;
}

async function listMyAddresses(req, res, next) {
  try {
    const cust = await withTransaction((t) => ensureCustomerForUser(req.auth.user, t));
    const [rows] = await sequelize.query("SELECT * FROM customer_addresses WHERE customer_id = ? AND status = 'active' ORDER BY is_default_shipping DESC, created_at DESC", { replacements: [cust.id] });
    return sendOk(res, { addresses: rows });
  } catch (err) { return next(err); }
}

async function addMyAddress(req, res, next) {
  try {
    const b = req.body;
    if (!b.recipientName || !b.mobile || !b.line1 || !b.pincode || !b.city || !b.state) {
      return next(Errors.validation("recipientName, mobile, line1, pincode, city, and state are required."));
    }
    const id = newId();
    await withTransaction(async (transaction) => {
      const cust = await ensureCustomerForUser(req.auth.user, transaction);
      await sequelize.query(
        `INSERT INTO customer_addresses (id, customer_id, label, recipient_name, mobile, line1, line2, landmark, pincode, city, state, country, is_default_shipping, is_default_billing, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'India', ?, ?, 'active', NOW(3), NOW(3))`,
        { replacements: [id, cust.id, b.label || "home", b.recipientName, b.mobile, b.line1, b.line2 || null, b.landmark || null, b.pincode, b.city, b.state, b.isDefaultShipping ? 1 : 0, b.isDefaultBilling ? 1 : 0], transaction }
      );
    });
    const [[row]] = await sequelize.query("SELECT * FROM customer_addresses WHERE id = ?", { replacements: [id] });
    return sendOk(res, { address: row }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- SERVER-AUTHORITATIVE CART (GUEST + CUSTOMER + MERGE) ----
async function resolveOrCreateCart(req, res, { userId = null, customerId = null } = {}) {
  if (userId) {
    const [rows] = await sequelize.query("SELECT * FROM carts WHERE user_id = ? AND status = 'active' LIMIT 1", { replacements: [userId] });
    if (rows.length > 0) return rows[0];
    const id = newId();
    await sequelize.query("INSERT INTO carts (id, user_id, customer_id, status, created_at, updated_at) VALUES (?, ?, ?, 'active', NOW(3), NOW(3))", { replacements: [id, userId, customerId] });
    const [[c]] = await sequelize.query("SELECT * FROM carts WHERE id = ?", { replacements: [id] });
    return c;
  }
  const rawGuest = req.cookies?.[GUEST_CART_COOKIE];
  if (rawGuest) {
    const [rows] = await sequelize.query("SELECT * FROM carts WHERE guest_token_hash = ? AND status = 'active' LIMIT 1", { replacements: [hashToken(rawGuest)] });
    if (rows.length > 0) return rows[0];
  }
  const token = generateOpaqueToken(24);
  const id = newId();
  await sequelize.query("INSERT INTO carts (id, guest_token_hash, status, created_at, updated_at) VALUES (?, ?, 'active', NOW(3), NOW(3))", { replacements: [id, hashToken(token)] });
  res.cookie(GUEST_CART_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/api/v1", maxAge: 14 * 24 * 3600 * 1000 });
  const [[c]] = await sequelize.query("SELECT * FROM carts WHERE id = ?", { replacements: [id] });
  return c;
}

async function getCart(req, res, next) {
  try {
    const cart = await resolveOrCreateCart(req, res, { userId: req.auth?.user?.id || null });
    const snap = await computeCartSnapshot(cart.id, { pincode: req.query.pincode || null });
    return sendOk(res, { cart: snap });
  } catch (err) { return next(err); }
}

async function addCartItem(req, res, next) {
  try {
    const { productId, variantId = null, quantity = 1 } = req.body;
    const qty = Math.max(1, Math.round(Number(quantity)));
    if (!productId) return next(Errors.validation("productId is required."));
    const [[prod]] = await sequelize.query("SELECT id, status FROM products WHERE id = ? LIMIT 1", { replacements: [productId] });
    if (!prod || prod.status !== "active") return next(Errors.notFound("Published product not found."));

    const cart = await resolveOrCreateCart(req, res, { userId: req.auth?.user?.id || null });
    const [existing] = await sequelize.query(
      "SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND (variant_id <=> ?) AND status = 'active' LIMIT 1",
      { replacements: [cart.id, productId, variantId] }
    );
    if (existing.length > 0) {
      await sequelize.query("UPDATE cart_items SET quantity = quantity + ?, updated_at = NOW(3) WHERE id = ?", { replacements: [qty, existing[0].id] });
    } else {
      await sequelize.query(
        "INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))",
        { replacements: [newId(), cart.id, productId, variantId, qty] }
      );
    }
    const snap = await computeCartSnapshot(cart.id);
    return sendOk(res, { cart: snap });
  } catch (err) { return next(err); }
}

async function applyCartCoupon(req, res, next) {
  try {
    const code = req.body.code ? String(req.body.code).trim().toUpperCase() : null;
    const cart = await resolveOrCreateCart(req, res, { userId: req.auth?.user?.id || null });
    await sequelize.query("UPDATE carts SET coupon_code = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [code, cart.id] });
    const snap = await computeCartSnapshot(cart.id);
    if (code && snap.couponMessage) {
      return next(Errors.validation(snap.couponMessage));
    }
    return sendOk(res, { cart: snap });
  } catch (err) { return next(err); }
}

async function mergeGuestCart(req, res, next) {
  try {
    const rawGuest = req.cookies?.[GUEST_CART_COOKIE];
    const cust = await withTransaction((t) => ensureCustomerForUser(req.auth.user, t));
    const userCart = await resolveOrCreateCart(req, res, { userId: req.auth.user.id, customerId: cust.id });
    if (rawGuest) {
      await withTransaction(async (transaction) => {
        const [[gCart]] = await sequelize.query("SELECT * FROM carts WHERE guest_token_hash = ? AND status = 'active' LIMIT 1", { replacements: [hashToken(rawGuest)], transaction });
        if (gCart && gCart.id !== userCart.id) {
          const [gItems] = await sequelize.query("SELECT * FROM cart_items WHERE cart_id = ? AND status = 'active'", { replacements: [gCart.id], transaction });
          for (const gi of gItems) {
            const [uHit] = await sequelize.query(
              "SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND (variant_id <=> ?) AND status = 'active' LIMIT 1",
              { replacements: [userCart.id, gi.product_id, gi.variant_id], transaction }
            );
            if (uHit.length > 0) {
              await sequelize.query("UPDATE cart_items SET quantity = quantity + ?, updated_at = NOW(3) WHERE id = ?", { replacements: [gi.quantity, uHit[0].id], transaction });
            } else {
              await sequelize.query("UPDATE cart_items SET cart_id = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [userCart.id, gi.id], transaction });
            }
          }
          await sequelize.query("UPDATE carts SET status = 'merged', updated_at = NOW(3) WHERE id = ?", { replacements: [gCart.id], transaction });
        }
      });
      res.clearCookie(GUEST_CART_COOKIE, { httpOnly: true, sameSite: "lax", path: "/api/v1" });
    }
    return sendOk(res, { cart: await computeCartSnapshot(userCart.id) });
  } catch (err) { return next(err); }
}

// ---- CHECKOUT & ORDER CREATION (Server-Authoritative, Atomic, Idempotent, Stock Reservation) ----
async function checkoutOrder(req, res, next) {
  try {
    const {
      warehouseId,
      deliveryMethod = "standard",
      paymentMethod = "cod",
      shippingAddress = null,
      billingAddress = null,
      pincode = null,
      taxRateBps = 0,
      isInterState = false,
      idempotencyKey,
      couponCode = null,
      guestCustomer = null,
      items: explicitItems = null,
    } = req.body;

    if (!idempotencyKey) return next(Errors.validation("idempotencyKey is required to prevent duplicate orders."));
    if (!warehouseId) return next(Errors.validation("warehouseId is required for stock reservation."));

    const out = await withTransaction(async (transaction) => {
      // Idempotency guard: prevent duplicate orders on retry/refresh/double-click
      const [dup] = await sequelize.query("SELECT * FROM orders WHERE idempotency_key = ? LIMIT 1", { replacements: [idempotencyKey], transaction });
      if (dup.length > 0) return { duplicate: true, order: dup[0] };

      let customer;
      if (req.auth?.user) {
        customer = await ensureCustomerForUser(req.auth.user, transaction);
      } else if (guestCustomer?.fullName) {
        const num = await nextDocumentNumber("CUST", transaction);
        const cid = newId();
        await sequelize.query(
          "INSERT INTO customers (id, customer_number, customer_type, full_name, mobile, email, credit_limit_paise, credit_approved, status, created_at, updated_at) VALUES (?, ?, 'guest', ?, ?, ?, 0, 0, 'active', NOW(3), NOW(3))",
          { replacements: [cid, num, guestCustomer.fullName, guestCustomer.mobile || null, guestCustomer.email || null], transaction }
        );
        const [[cRow]] = await sequelize.query("SELECT * FROM customers WHERE id = ?", { replacements: [cid], transaction });
        customer = cRow;
      } else {
        throw Errors.validation("Authenticated user or guestCustomer.fullName is required.");
      }

      // Resolve authoritative product items from DB (IGNORE any client price/discount/tax!)
      let lineRequests = explicitItems;
      if (!lineRequests || !lineRequests.length) {
        const [[cart]] = await sequelize.query(
          "SELECT * FROM carts WHERE user_id = ? AND status = 'active' LIMIT 1",
          { replacements: [req.auth?.user?.id || ""], transaction }
        );
        if (!cart) throw Errors.validation("Cart is empty.");
        const [ci] = await sequelize.query("SELECT product_id AS productId, variant_id AS variantId, quantity FROM cart_items WHERE cart_id = ? AND status = 'active'", { replacements: [cart.id], transaction });
        lineRequests = ci;
      }
      if (!lineRequests || !lineRequests.length) throw Errors.validation("No items to checkout.");

      // Sort deterministically for deadlock prevention
      const sortedReqs = [...lineRequests].sort((a, b) =>
        makeBalanceKey(a.productId, a.variantId, warehouseId).localeCompare(makeBalanceKey(b.productId, b.variantId, warehouseId))
      );

      let subtotalPaise = 0;
      const pricedLines = [];
      for (const lr of sortedReqs) {
        const [[pr]] = await sequelize.query(
          `SELECT p.id, p.title, p.sku, p.warranty_config_json, p.status AS pstatus,
                  pv.id AS vid, pv.name AS vname, pv.sku AS vsku, pv.attributes_json,
                  COALESCE(pvpr.selling_price_paise, bpr.selling_price_paise) AS sell_paise,
                  COALESCE(pvpr.promo_price_paise, bpr.promo_price_paise) AS promo_paise,
                  COALESCE(pvpr.tax_mode, bpr.tax_mode, 'unconfigured') AS tax_mode
           FROM products p
           LEFT JOIN product_variants pv ON pv.id = ? AND pv.product_id = p.id
           LEFT JOIN product_prices bpr ON bpr.product_id = p.id AND bpr.variant_id IS NULL AND bpr.status = 'active'
           LEFT JOIN product_prices pvpr ON pvpr.product_id = p.id AND pvpr.variant_id = pv.id AND pvpr.status = 'active'
           WHERE p.id = ? LIMIT 1`,
          { replacements: [lr.variantId || null, lr.productId], transaction }
        );
        if (!pr || pr.pstatus !== "active" || pr.sell_paise === null) {
          throw Errors.validation(`Product unavailable or unpriced: ${lr.productId}`);
        }
        const unit = Number(pr.promo_paise ?? pr.sell_paise);
        const qty = Math.max(1, Math.round(Number(lr.quantity)));
        const gross = unit * qty;
        subtotalPaise += gross;
        pricedLines.push({ pr, qty, unit, gross });
      }

      let discountPaise = 0;
      let freeDelivery = false;
      if (couponCode) {
        const [[offer]] = await sequelize.query("SELECT * FROM offers_coupons WHERE code = ? LIMIT 1 FOR UPDATE", { replacements: [String(couponCode).toUpperCase()], transaction });
        const ev = evaluateCoupon(offer, subtotalPaise);
        if (!ev.valid) throw Errors.validation(ev.reason);
        discountPaise = ev.discountPaise;
        freeDelivery = Boolean(ev.freeDelivery);
        await sequelize.query("UPDATE offers_coupons SET used_count = used_count + 1, updated_at = NOW(3) WHERE id = ?", { replacements: [offer.id], transaction });
      }

      let deliveryChargePaise = null;
      if (pincode) {
        const [[dz]] = await sequelize.query("SELECT * FROM delivery_zones WHERE pincode = ? AND status = 'active' LIMIT 1", { replacements: [String(pincode)], transaction });
        if (dz && dz.serviceable) {
          deliveryChargePaise = freeDelivery || (dz.free_delivery_threshold_paise !== null && subtotalPaise >= Number(dz.free_delivery_threshold_paise))
            ? 0
            : (dz.delivery_charge_paise !== null ? Number(dz.delivery_charge_paise) : null);
        }
      }

      // Reserve stock atomically via Phase 2C engine
      const rsvRef = await nextDocumentNumber("RSV", transaction);
      const rsvId = newId();
      await sequelize.query(
        "INSERT INTO stock_reservations (id, reference, idempotency_key, purpose, expires_at, status, created_by, created_at, updated_at) VALUES (?, ?, ?, 'checkout', ?, 'active', ?, NOW(3), NOW(3))",
        { replacements: [rsvId, rsvRef, `ORD-RSV:${idempotencyKey}`, new Date(Date.now() + 30 * 60000), req.auth?.user?.id || null], transaction }
      );
      for (const pl of pricedLines) {
        await postStockMovement(
          {
            idempotencyKey: `ORD-RSV:${rsvId}:${pl.pr.id}:${pl.pr.vid || "BASE"}`,
            movementType: "reserve",
            productId: pl.pr.id,
            variantId: pl.pr.vid || null,
            warehouseId,
            quantity: pl.qty,
            referenceType: "stock_reservation",
            referenceId: rsvId,
            reason: "Order checkout reservation",
            actorUserId: req.auth?.user?.id || null,
          },
          transaction
        );
        await sequelize.query(
          "INSERT INTO stock_reservation_items (id, reservation_id, product_id, variant_id, warehouse_id, quantity, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))",
          { replacements: [newId(), rsvId, pl.pr.id, pl.pr.vid || null, warehouseId, pl.qty], transaction }
        );
      }

      // Totals + GST
      let taxableTotal = 0; let cgstTotal = 0; let sgstTotal = 0; let igstTotal = 0; let taxTotal = 0; let lineSum = 0;
      const orderId = newId();
      const reference = await nextDocumentNumber("ORD", transaction);
      const finalLines = pricedLines.map((pl) => {
        const allocDisc = subtotalPaise > 0 ? Math.round((discountPaise * pl.gross) / subtotalPaise) : 0;
        const gst = calculateLineGst({ grossPaise: pl.gross, discountPaise: allocDisc, taxMode: pl.pr.tax_mode, rateBps: taxRateBps, isInterState });
        taxableTotal += gst.taxablePaise; cgstTotal += gst.cgstPaise; sgstTotal += gst.sgstPaise; igstTotal += gst.igstPaise; taxTotal += gst.taxPaise; lineSum += gst.lineTotalPaise;
        return { ...pl, allocDisc, ...gst };
      });
      const grandTotalPaise = lineSum + (deliveryChargePaise || 0);

      await sequelize.query(
        `INSERT INTO orders
         (id, reference, idempotency_key, channel, customer_id, user_id, warehouse_id, reservation_id,
          order_status, payment_status, fulfillment_status, refund_status, delivery_method,
          shipping_address_json, billing_address_json, coupon_code,
          subtotal_paise, discount_paise, delivery_charge_paise, taxable_paise, cgst_paise, sgst_paise, igst_paise, tax_paise, grand_total_paise,
          currency, created_at, updated_at)
         VALUES (?, ?, ?, 'website', ?, ?, ?, ?, 'awaiting_payment', 'pending', 'unfulfilled', 'none', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', NOW(3), NOW(3))`,
        {
          replacements: [
            orderId, reference, idempotencyKey, customer.id, req.auth?.user?.id || null, warehouseId, rsvId,
            deliveryMethod, shippingAddress ? JSON.stringify(shippingAddress) : null, billingAddress ? JSON.stringify(billingAddress) : null,
            couponCode ? String(couponCode).toUpperCase() : null,
            subtotalPaise, discountPaise, deliveryChargePaise, taxableTotal, cgstTotal, sgstTotal, igstTotal, taxTotal, grandTotalPaise,
          ],
          transaction,
        }
      );

      for (const fl of finalLines) {
        await sequelize.query(
          `INSERT INTO order_items
           (id, order_id, product_id, variant_id, title_snapshot, sku_snapshot, variant_snapshot_json, warranty_snapshot_json,
            quantity, fulfilled_qty, returned_qty, unit_price_paise, discount_paise, tax_mode, tax_rate_bps, cgst_paise, sgst_paise, igst_paise, line_total_paise, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
          {
            replacements: [
              newId(), orderId, fl.pr.id, fl.pr.vid || null, fl.pr.title, fl.pr.vsku || fl.pr.sku,
              fl.pr.attributes_json ? JSON.stringify(fl.pr.attributes_json) : null,
              fl.pr.warranty_config_json ? JSON.stringify(fl.pr.warranty_config_json) : null,
              fl.qty, fl.unit, fl.allocDisc, fl.pr.tax_mode, Math.round(Number(taxRateBps) || 0),
              fl.cgstPaise, fl.sgstPaise, fl.igstPaise, fl.lineTotalPaise,
            ],
            transaction,
          }
        );
      }

      await sequelize.query(
        "INSERT INTO order_status_history (id, order_id, from_status, to_status, note, actor_user_id, status, created_at, updated_at) VALUES (?, ?, NULL, 'awaiting_payment', 'Order created via checkout', ?, 'recorded', NOW(3), NOW(3))",
        { replacements: [newId(), orderId, req.auth?.user?.id || null], transaction }
      );
      await sequelize.query(
        "INSERT INTO payments (id, order_id, method, amount_paise, provider, verification_status, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'pending_gateway', 'unverified', 'pending', NOW(3), NOW(3))",
        { replacements: [newId(), orderId, paymentMethod, grandTotalPaise], transaction }
      );
      await emitAccountingEvent(transaction, {
        eventKey: `ORD-CREATED:${orderId}`,
        eventType: "sales.order_created",
        entityType: "order",
        entityId: orderId,
        payload: { reference, subtotalPaise, discountPaise, taxPaise: taxTotal, grandTotalPaise },
      });
      await queueNotification(transaction, {
        eventKey: `NOTIF:ORD-CONF:${orderId}`,
        userId: req.auth?.user?.id || null,
        channel: "in_app",
        templateKey: "order_placed",
        title: `Order ${reference} placed`,
        payload: { reference, grandTotalPaise },
      });

      return { duplicate: false, order: { id: orderId, reference, reservationId: rsvId, subtotalPaise, discountPaise, taxPaise: taxTotal, grandTotalPaise, orderStatus: "awaiting_payment" } };
    });

    return sendOk(res, out, { status: out.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

// Customer-scoped order history (strict ownership!)
async function listMyOrders(req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", { replacements: [req.auth.user.id] });
    return sendOk(res, { orders: rows });
  } catch (err) { return next(err); }
}

async function getMyOrder(req, res, next) {
  try {
    const [[order]] = await sequelize.query("SELECT * FROM orders WHERE reference = ? AND user_id = ? LIMIT 1", { replacements: [req.params.reference, req.auth.user.id] });
    if (!order) return next(Errors.notFound("Order not found."));
    const [items] = await sequelize.query("SELECT * FROM order_items WHERE order_id = ?", { replacements: [order.id] });
    return sendOk(res, { order: { ...order, items } });
  } catch (err) { return next(err); }
}

async function listAdminOrders(req, res, next) {
  try {
    const [rows] = await sequelize.query(
      `SELECT o.*, c.full_name AS customer_name, c.customer_number
       FROM orders o JOIN customers c ON c.id = o.customer_id
       ORDER BY o.created_at DESC LIMIT 100`
    );
    return sendOk(res, { orders: rows });
  } catch (err) { return next(err); }
}

async function transitionOrderStatus(req, res, next) {
  try {
    const { toStatus, note = "" } = req.body;
    await withTransaction(async (transaction) => {
      const [[order]] = await sequelize.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", { replacements: [req.params.id], transaction });
      if (!order) throw Errors.notFound("Order not found.");
      if (!canTransitionOrder(order.order_status, toStatus)) {
        throw Errors.conflict(`Invalid transition from '${order.order_status}' to '${toStatus}'.`);
      }
      await sequelize.query("UPDATE orders SET order_status = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [toStatus, order.id], transaction });
      await sequelize.query(
        "INSERT INTO order_status_history (id, order_id, from_status, to_status, note, actor_user_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'recorded', NOW(3), NOW(3))",
        { replacements: [newId(), order.id, order.order_status, toStatus, note || null, req.auth.user.id], transaction }
      );
      if (toStatus === "cancelled" && order.reservation_id) {
        const [[rsv]] = await sequelize.query("SELECT * FROM stock_reservations WHERE id = ? FOR UPDATE", { replacements: [order.reservation_id], transaction });
        if (rsv && rsv.status === "active") {
          const [rItems] = await sequelize.query("SELECT * FROM stock_reservation_items WHERE reservation_id = ? AND status = 'active'", { replacements: [rsv.id], transaction });
          for (const it of rItems) {
            await postStockMovement(
              { idempotencyKey: `ORD-CANCEL-REL:${order.id}:${it.id}`, movementType: "release_reserve", productId: it.product_id, variantId: it.variant_id, warehouseId: it.warehouse_id, quantity: it.quantity, referenceType: "order_cancel", referenceId: order.id, reason: "Order cancelled", actorUserId: req.auth.user.id },
              transaction
            );
            await sequelize.query("UPDATE stock_reservation_items SET status = 'released', updated_at = NOW(3) WHERE id = ?", { replacements: [it.id], transaction });
          }
          await sequelize.query("UPDATE stock_reservations SET status = 'released', updated_at = NOW(3) WHERE id = ?", { replacements: [rsv.id], transaction });
        }
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "order.status_changed", entityType: "order", entityId: order.id, requestId: res.locals.requestId, before: { status: order.order_status }, after: { status: toStatus }, ipAddress: req.ip }, { transaction });
    });
    return sendOk(res, { id: req.params.id, orderStatus: toStatus });
  } catch (err) { return next(err); }
}

// HMAC-verified idempotent Payment Webhook scaffold (no live gateway active!)
async function handlePaymentWebhook(req, res, next) {
  try {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || "";
    const sig = req.headers["x-webhook-signature"];
    if (!verifyWebhookHmac(JSON.stringify(req.body), sig, secret)) {
      return next(Errors.forbidden("Invalid webhook signature."));
    }
    const { providerEventId, orderId, status = "captured", amountPaise, providerRef = null } = req.body;
    if (!providerEventId || !orderId) return next(Errors.validation("providerEventId and orderId required."));

    const out = await withTransaction(async (transaction) => {
      const [dup] = await sequelize.query("SELECT id FROM payments WHERE provider_event_id = ? LIMIT 1", { replacements: [providerEventId], transaction });
      if (dup.length > 0) return { duplicate: true };
      const pid = newId();
      await sequelize.query(
        "INSERT INTO payments (id, order_id, method, amount_paise, provider, provider_ref, provider_event_id, verification_status, status, captured_at, created_at, updated_at) VALUES (?, ?, 'upi', ?, 'webhook', ?, ?, 'webhook_verified', ?, NOW(3), NOW(3), NOW(3))",
        { replacements: [pid, orderId, Math.round(Number(amountPaise) || 0), providerRef, providerEventId, status], transaction }
      );
      if (status === "captured") {
        await sequelize.query("UPDATE orders SET payment_status = 'paid', order_status = IF(order_status='awaiting_payment','confirmed',order_status), updated_at = NOW(3) WHERE id = ?", { replacements: [orderId], transaction });
        await emitAccountingEvent(transaction, { eventKey: `PAY-CAP:${pid}`, eventType: "payment.captured", entityType: "payment", entityId: pid, payload: { orderId, amountPaise } });
      }
      return { duplicate: false, paymentId: pid };
    });
    return sendOk(res, out);
  } catch (err) { return next(err); }
}

module.exports = {
  listCustomers,
  createCustomer,
  listMyAddresses,
  addMyAddress,
  getCart,
  addCartItem,
  applyCartCoupon,
  mergeGuestCart,
  checkoutOrder,
  listMyOrders,
  getMyOrder,
  listAdminOrders,
  transitionOrderStatus,
  handlePaymentWebhook,
};
