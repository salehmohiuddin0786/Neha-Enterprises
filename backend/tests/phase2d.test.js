process.env.NODE_ENV = "test";
const crypto = require("crypto");
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const { Category, Product, ProductPrice } = require("../src/models/catalogue");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");
const { calculateLineGst, paiseToWordsINR } = require("../src/services/gstTaxService");

const TAG = `p2d_${Date.now()}`;
const WH_SECRET = "test_webhook_secret_2d_only";
process.env.PAYMENT_WEBHOOK_SECRET = WH_SECRET;

describe("Neha Enterprises Phase 2D Commerce, POS, Orders, Returns, Refunds, B2B & GST", () => {
  const app = createApp();
  const ids = { users: [], custIds: [], prodIds: [], catIds: [], locIds: [], whIds: [], ordIds: [], qIds: [] };
  let ownerAgent, ownerCsrf, custAgent, custCsrf, whId, prodId, serialId, customerId, otherCustAgent;

  async function createStaff(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass2D_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `2D-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
    const role = await Role.findOne({ where: { slug: roleSlug } });
    await UserRole.create({ id: newId(), userId: id, roleId: role.id, status: "active" });
    ids.users.push(id);
    const agent = request.agent(app);
    const r = await agent.post("/api/v1/admin/auth/login").send({ identifier: email, password: pwd });
    return { agent, csrf: r.body.data.session.csrfToken };
  }

  beforeAll(async () => {
    const o = await createStaff("super-admin");
    ownerAgent = o.agent; ownerCsrf = o.csrf;

    // Two isolated customers for cross-account order isolation check
    const c1 = request.agent(app);
    const r1 = await c1.post("/api/v1/auth/register").send({ fullName: "Cust One", email: `${TAG}_c1@example.invalid`, password: "CustPassword1" });
    custAgent = c1; custCsrf = r1.body.data.session.csrfToken;
    ids.users.push(r1.body.data.user.id);

    const c2 = request.agent(app);
    const r2 = await c2.post("/api/v1/auth/register").send({ fullName: "Cust Two", email: `${TAG}_c2@example.invalid`, password: "CustPassword2" });
    otherCustAgent = c2;
    ids.users.push(r2.body.data.user.id);

    // Location + Warehouse + Product + Opening Stock (20 units)
    const loc = await ownerAgent.post("/api/v1/admin/locations").set("X-CSRF-Token", ownerCsrf).send({ code: `L2D-${TAG.slice(-5)}`, name: "2D WH Loc", locationType: "warehouse" });
    ids.locIds.push(loc.body.data.location.id);
    const wh = await ownerAgent.post("/api/v1/admin/warehouses").set("X-CSRF-Token", ownerCsrf).send({ code: `W2D-${TAG.slice(-5)}`, name: "2D WH", locationId: loc.body.data.location.id });
    whId = wh.body.data.warehouse.id;
    ids.whIds.push(whId);

    const cat = await Category.create({ id: newId(), name: `Cat ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-cat`, status: "active" });
    ids.catIds.push(cat.id);
    const prod = await Product.create({ id: newId(), sku: `SKU-${TAG}`, title: `Phone ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-phone`, categoryId: cat.id, status: "active" });
    await ProductPrice.create({ id: newId(), productId: prod.id, sellingPricePaise: 1000000, taxMode: "exclusive", currency: "INR", status: "active" }); // ₹10,000 excl
    prodId = prod.id;
    ids.prodIds.push(prod.id);

    await ownerAgent.post("/api/v1/admin/inventory/opening-stock").set("X-CSRF-Token", ownerCsrf).send({ productId: prodId, warehouseId: whId, quantity: 20, unitCostPaise: 700000 });

    const sr = await ownerAgent.post("/api/v1/admin/inventory/serials").set("X-CSRF-Token", ownerCsrf).send({ productId: prodId, warehouseId: whId, serialNumber: `SN2D-${TAG}` });
    serialId = sr.body.data.id;
    await ownerAgent.post(`/api/v1/admin/inventory/serials/${serialId}/inspect`).set("X-CSRF-Token", ownerCsrf).send({ inspectionStatus: "passed" });

    const custRes = await ownerAgent.post("/api/v1/admin/customers").set("X-CSRF-Token", ownerCsrf).send({ fullName: "Walk-in QA", mobile: "9" + String(Date.now()).slice(-9), customerType: "retail" });
    customerId = custRes.body.data.customer.id;
    ids.custIds.push(customerId);
  });

  afterAll(async () => {
    const { CustomerProfile } = require("../src/models");
    await sequelize.query("DELETE FROM commercial_documents WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM notifications WHERE user_id IN (?)", { replacements: [ids.users] });
    await sequelize.query("DELETE FROM refunds WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM return_items WHERE return_id IN (SELECT id FROM returns WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?)))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM returns WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM fulfillment_items WHERE fulfillment_id IN (SELECT id FROM fulfillments WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM fulfillments WHERE warehouse_id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM payments WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM order_status_history WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM quotation_items WHERE quotation_id IN (SELECT id FROM quotations WHERE customer_id IN (?))", { replacements: [ids.custIds] });
    await sequelize.query("DELETE FROM quotations WHERE customer_id IN (?)", { replacements: [ids.custIds] });
    await sequelize.query("DELETE FROM orders WHERE warehouse_id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM pos_cash_movements WHERE pos_session_id IN (SELECT id FROM pos_sessions WHERE warehouse_id IN (?))", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM pos_sessions WHERE warehouse_id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM stock_reservation_items WHERE warehouse_id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM stock_reservations WHERE id NOT IN (SELECT reservation_id FROM stock_reservation_items)");
    await sequelize.query("DELETE FROM inventory_serial_events WHERE serial_id = ?", { replacements: [serialId] });
    await sequelize.query("DELETE FROM inventory_serials WHERE id = ?", { replacements: [serialId] });
    await sequelize.query("DELETE FROM cart_items WHERE product_id IN (?)", { replacements: [ids.prodIds] });
    await sequelize.query("DELETE FROM carts WHERE user_id IN (?)", { replacements: [ids.users] });
    await sequelize.query("DELETE FROM inventory_cost_layers WHERE product_id IN (?)", { replacements: [ids.prodIds] });
    await sequelize.query("DELETE FROM accounting_event_outbox WHERE event_key LIKE ?", { replacements: [`%${TAG}%`] });
    await sequelize.query("DELETE FROM stock_movements WHERE warehouse_id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM stock_balances WHERE warehouse_id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM delivery_zones WHERE pincode = '500001'");
    await sequelize.query("DELETE FROM customers WHERE id IN (?) OR user_id IN (?)", { replacements: [ids.custIds, ids.users] });
    await sequelize.query("DELETE FROM warehouses WHERE id IN (?)", { replacements: [ids.whIds] });
    await sequelize.query("DELETE FROM locations WHERE id IN (?)", { replacements: [ids.locIds] });
    await ProductPrice.destroy({ where: { productId: ids.prodIds } });
    await Product.destroy({ where: { id: ids.prodIds } });
    await Category.destroy({ where: { id: ids.catIds } });
    await AuditLog.update({ actorUserId: null }, { where: { actorUserId: ids.users } });
    await AuthSession.destroy({ where: { userId: ids.users } });
    await UserRole.destroy({ where: { userId: ids.users } });
    await StaffProfile.destroy({ where: { userId: ids.users } });
    await CustomerProfile.destroy({ where: { userId: ids.users } });
    await User.destroy({ where: { id: ids.users } });
    await closeDatabase();
  });

  test("GST calculation engine handles inclusive, exclusive, intra-state CGST/SGST & inter-state IGST", () => {
    const excl = calculateLineGst({ grossPaise: 100000, taxMode: "exclusive", rateBps: 1800, isInterState: false });
    expect(excl.cgstPaise).toBe(9000);
    expect(excl.sgstPaise).toBe(9000);
    expect(excl.lineTotalPaise).toBe(118000);

    const incl = calculateLineGst({ grossPaise: 118000, taxMode: "inclusive", rateBps: 1800, isInterState: true });
    expect(incl.taxablePaise).toBe(100000);
    expect(incl.igstPaise).toBe(18000);
    expect(incl.lineTotalPaise).toBe(118000);

    expect(paiseToWordsINR(118000)).toContain("1,180");
  });

  test("Server-authoritative cart ignores tampered prices, checks PIN zone, runs idempotent checkout & isolates orders", async () => {
    await ownerAgent.post("/api/v1/admin/delivery/zones").set("X-CSRF-Token", ownerCsrf).send({ pincode: "500001", city: "Hyderabad", state: "Telangana", deliveryChargePaise: 15000, freeDeliveryThresholdPaise: 500000 });
    const pin = await request(app).get("/api/v1/delivery/check/500001");
    expect(pin.body.data.serviceable).toBe(true);

    // Add item with fake client price=1 (MUST be ignored!)
    const added = await custAgent.post("/api/v1/cart/items").set("X-CSRF-Token", custCsrf).send({ productId: prodId, quantity: 2, unitPricePaise: 1 });
    expect(added.status).toBe(200);
    expect(added.body.data.cart.subtotalPaise).toBe(2000000); // authoritative ₹20,000!

    const idk = `CHK-${TAG}`;
    const chk = await custAgent.post("/api/v1/checkout").set("X-CSRF-Token", custCsrf).send({ warehouseId: whId, pincode: "500001", taxRateBps: 1800, idempotencyKey: idk });
    expect(chk.status).toBe(201);
    const ord = chk.body.data.order;
    expect(ord.subtotalPaise).toBe(2000000);
    expect(ord.taxPaise).toBe(360000);
    expect(ord.grandTotalPaise).toBe(2360000); // free delivery >= ₹5,000!

    // Duplicate retry returns same order cleanly
    const dup = await custAgent.post("/api/v1/checkout").set("X-CSRF-Token", custCsrf).send({ warehouseId: whId, idempotencyKey: idk });
    expect(dup.body.data.duplicate).toBe(true);

    // Cross-customer order isolation check!
    expect((await otherCustAgent.get(`/api/v1/account/orders/${ord.reference}`)).status).toBe(404);
    expect((await custAgent.get(`/api/v1/account/orders/${ord.reference}`)).status).toBe(200);

    // Payment webhook signature verification + idempotency
    const body = { providerEventId: `EVT-${TAG}`, orderId: ord.id, status: "captured", amountPaise: ord.grandTotalPaise };
    expect((await request(app).post("/api/v1/webhooks/payments").set("X-Webhook-Signature", "bad").send(body)).status).toBe(403);
    const sig = crypto.createHmac("sha256", WH_SECRET).update(JSON.stringify(body)).digest("hex");
    expect((await request(app).post("/api/v1/webhooks/payments").set("X-Webhook-Signature", sig).send(body)).status).toBe(200);
    expect((await request(app).post("/api/v1/webhooks/payments").set("X-Webhook-Signature", sig).send(body)).body.data.duplicate).toBe(true);

    // Fulfill order (releases reservation & issues stock ONCE)
    const det = await custAgent.get(`/api/v1/account/orders/${ord.reference}`);
    const oiId = det.body.data.order.items[0].id;
    const ful = await ownerAgent.post(`/api/v1/admin/orders/${ord.id}/fulfill`).set("X-CSRF-Token", ownerCsrf).send({ warehouseId: whId, items: [{ orderItemId: oiId, quantity: 2 }] });
    expect(ful.status).toBe(201);
    expect(ful.body.data.fulfillment.fulfillmentStatus).toBe("fulfilled");

    // Return 1 unit (enters quality_hold), block excess return (2 more when only 1 left)
    const ret = await custAgent.post("/api/v1/account/returns").set("X-CSRF-Token", custCsrf).send({ orderId: ord.id, reason: "Screen defect", items: [{ orderItemId: oiId, quantity: 1 }] });
    expect(ret.status).toBe(201);
    expect((await custAgent.post("/api/v1/account/returns").set("X-CSRF-Token", custCsrf).send({ orderId: ord.id, reason: "Too many", items: [{ orderItemId: oiId, quantity: 2 }] })).status).toBe(409);

    // Refund partial ₹5,000, block duplicate idempotency & excess refund
    const rfd = await ownerAgent.post("/api/v1/admin/refunds").set("X-CSRF-Token", ownerCsrf).send({ orderId: ord.id, returnId: ret.body.data.returnRequest.id, amountPaise: 500000, idempotencyKey: `RFD-${TAG}` });
    expect(rfd.status).toBe(201);
    expect((await ownerAgent.post("/api/v1/admin/refunds").set("X-CSRF-Token", ownerCsrf).send({ orderId: ord.id, amountPaise: 500000, idempotencyKey: `RFD-${TAG}` })).body.data.duplicate).toBe(true);
    expect((await ownerAgent.post("/api/v1/admin/refunds").set("X-CSRF-Token", ownerCsrf).send({ orderId: ord.id, amountPaise: 99999999, idempotencyKey: `RFD-EXC-${TAG}` })).status).toBe(409);
  });

  test("Retail POS atomic split-payment sale, serial allocation, duplicate serial block & cashier reconciliation", async () => {
    const sess = await ownerAgent.post("/api/v1/admin/pos/sessions").set("X-CSRF-Token", ownerCsrf).send({ warehouseId: whId, openingCashPaise: 200000 });
    expect(sess.status).toBe(201);
    const sid = sess.body.data.session.id;

    // Split payment: ₹5,000 cash + ₹5,000 UPI = ₹10,000 + serial allocated!
    const sale = await ownerAgent.post("/api/v1/admin/pos/sales").set("X-CSRF-Token", ownerCsrf).send({
      posSessionId: sid,
      warehouseId: whId,
      customerId,
      items: [{ productId: prodId, quantity: 1, serialId }],
      payments: [{ method: "cash", amountPaise: 500000 }, { method: "upi", amountPaise: 500000 }],
      idempotencyKey: `POS-${TAG}`,
    });
    expect(sale.status).toBe(201);
    expect(sale.body.data.order.invoiceReference).toBeTruthy();

    // Duplicate serial sale blocked!
    const dupSer = await ownerAgent.post("/api/v1/admin/pos/sales").set("X-CSRF-Token", ownerCsrf).send({
      posSessionId: sid, warehouseId: whId, customerId,
      items: [{ productId: prodId, quantity: 1, serialId }],
      payments: [{ method: "cash", amountPaise: 1000000 }],
      idempotencyKey: `POS-DUP-SER-${TAG}`,
    });
    expect(dupSer.status).toBe(409);

    // Close cashier session: expected = opening ₹2,000 + cash ₹5,000 = ₹7,000
    const closed = await ownerAgent.post(`/api/v1/admin/pos/sessions/${sid}/close`).set("X-CSRF-Token", ownerCsrf).send({ closingCashPaise: 700000 });
    expect(closed.body.data.session.expectedCashPaise).toBe(700000);
    expect(closed.body.data.session.variancePaise).toBe(0);
  });

  test("B2B quotation creation, conversion to order & PC build save + live sales summary", async () => {
    const pc = await custAgent.post("/api/v1/pc-builds").set("X-CSRF-Token", custCsrf).send({ name: "Workstation", buildMode: "workstation", slots: {}, compatStatus: "unknown" });
    expect(pc.status).toBe(201);

    const qt = await ownerAgent.post("/api/v1/admin/quotations").set("X-CSRF-Token", ownerCsrf).send({ customerId, quoteType: "b2b", pcBuildId: pc.body.data.build.id, items: [{ productId: prodId, quantity: 2, unitPricePaise: 950000 }] });
    expect(qt.status).toBe(201);
    const qid = qt.body.data.quotation.id;

    const conv = await ownerAgent.post(`/api/v1/admin/quotations/${qid}/convert`).set("X-CSRF-Token", ownerCsrf).send({ warehouseId: whId });
    expect(conv.status).toBe(201);
    expect((await ownerAgent.post(`/api/v1/admin/quotations/${qid}/convert`).set("X-CSRF-Token", ownerCsrf).send({ warehouseId: whId })).status).toBe(409);

    const sum = await ownerAgent.get("/api/v1/admin/reports/sales-summary");
    expect(sum.status).toBe(200);
    expect(Number(sum.body.data.summary.totalOrders)).toBeGreaterThanOrEqual(3);
  });
});
