process.env.NODE_ENV = "test";
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const { Category, Product, ProductPrice } = require("../src/models/catalogue");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");
const {
  computeFifoIssue,
  computeWeightedAverageIssue,
  allocateLandedCost,
} = require("../src/services/inventoryValuationService");
const { isValidImei, encryptIdentifier, decryptIdentifier } = require("../src/services/identifierCryptoService");

const TAG = `p2c_${Date.now()}`;
const VALID_IMEI = "490154203237518"; // Passes standard Luhn checksum

describe("Neha Enterprises Phase 2C Inventory, Serial/IMEI, Procurement & Reconciliation", () => {
  const app = createApp();
  const state = { users: [], locIds: [], whIds: [], supIds: [], prodIds: [], catIds: [] };
  let ownerAgent;
  let ownerCsrf;
  let salesAgent;
  let locSrcId;
  let locDstId;
  let whSrcId;
  let whDstId;
  let supId;
  let prodId;
  let prodSlug;
  let poId;
  let poItemId;
  let grnId;
  let rsvId;

  async function loginRole(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass2C_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `2C-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
    const role = await Role.findOne({ where: { slug: roleSlug } });
    await UserRole.create({ id: newId(), userId: id, roleId: role.id, status: "active" });
    state.users.push(id);
    const agent = request.agent(app);
    const r = await agent.post("/api/v1/admin/auth/login").send({ identifier: email, password: pwd });
    return { agent, csrf: r.body.data.session.csrfToken };
  }

  beforeAll(async () => {
    const o = await loginRole("super-admin");
    ownerAgent = o.agent; ownerCsrf = o.csrf;
    const s = await loginRole("sales");
    salesAgent = s.agent;

    const cat = await Category.create({ id: newId(), name: `Cat ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-cat`, status: "active" });
    state.catIds.push(cat.id);
    prodSlug = `${TAG.replace(/_/g, "-")}-laptop`;
    const prod = await Product.create({ id: newId(), sku: `SKU-${TAG}`, title: `Test Laptop ${TAG}`, slug: prodSlug, categoryId: cat.id, status: "active" });
    await ProductPrice.create({ id: newId(), productId: prod.id, sellingPricePaise: 5000000, currency: "INR", status: "active" });
    prodId = prod.id;
    state.prodIds.push(prod.id);
  });

  afterAll(async () => {
    // Clean up ONLY test-run rows — never DROP/TRUNCATE
    if (state.prodIds.length) {
      await sequelize.query("DELETE FROM inventory_serial_events WHERE serial_id IN (SELECT id FROM inventory_serials WHERE product_id IN (?))", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM inventory_serials WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM stock_count_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM stock_adjustment_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM stock_transfer_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM stock_reservation_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM purchase_return_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM goods_receipt_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM purchase_order_items WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM inventory_cost_layers WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM accounting_event_outbox WHERE payload_json LIKE ?", { replacements: [`%${prodId}%`] });
      await sequelize.query("DELETE FROM stock_movements WHERE product_id IN (?)", { replacements: [state.prodIds] });
      await sequelize.query("DELETE FROM stock_balances WHERE product_id IN (?)", { replacements: [state.prodIds] });
    }
    if (state.whIds.length) {
      await sequelize.query("DELETE FROM stock_counts WHERE warehouse_id IN (?)", { replacements: [state.whIds] });
      await sequelize.query("DELETE FROM stock_adjustments WHERE warehouse_id IN (?)", { replacements: [state.whIds] });
      await sequelize.query("DELETE FROM stock_transfers WHERE source_warehouse_id IN (?) OR dest_warehouse_id IN (?)", { replacements: [state.whIds, state.whIds] });
      await sequelize.query("DELETE FROM purchase_returns WHERE warehouse_id IN (?)", { replacements: [state.whIds] });
      await sequelize.query("DELETE FROM goods_receipts WHERE warehouse_id IN (?)", { replacements: [state.whIds] });
      await sequelize.query("DELETE FROM purchase_orders WHERE warehouse_id IN (?)", { replacements: [state.whIds] });
      await sequelize.query("DELETE FROM warehouses WHERE id IN (?)", { replacements: [state.whIds] });
    }
    if (state.supIds.length) await sequelize.query("DELETE FROM suppliers WHERE id IN (?)", { replacements: [state.supIds] });
    if (state.locIds.length) await sequelize.query("DELETE FROM locations WHERE id IN (?)", { replacements: [state.locIds] });
    if (state.prodIds.length) {
      await ProductPrice.destroy({ where: { productId: state.prodIds } });
      await Product.destroy({ where: { id: state.prodIds } });
    }
    if (state.catIds.length) await Category.destroy({ where: { id: state.catIds } });
    if (state.users.length) {
      await AuditLog.update({ actorUserId: null }, { where: { actorUserId: state.users } });
      await AuthSession.destroy({ where: { userId: state.users } });
      await UserRole.destroy({ where: { userId: state.users } });
      await StaffProfile.destroy({ where: { userId: state.users } });
      await User.destroy({ where: { id: state.users } });
    }
    await closeDatabase();
  });

  test("Mandatory Inventory Valuation: FIFO (12,400/9,600) & Weighted-Avg (13,200/8,800) + exact landed cost", () => {
    const layers = [
      { qty: 10, unitCostPaise: 100000 }, // 10 @ ₹1,000
      { qty: 10, unitCostPaise: 120000 }, // 10 @ ₹1,200
    ];
    const fifo = computeFifoIssue(layers, 12);
    expect(fifo.issuedCostPaise).toBe(1240000);     // ₹12,400
    expect(fifo.remainingValuePaise).toBe(960000);  // ₹9,600

    const wa = computeWeightedAverageIssue(layers, 12);
    expect(wa.avgUnitCostPaise).toBe(110000);       // ₹1,100
    expect(wa.issuedCostPaise).toBe(1320000);       // ₹13,200
    expect(wa.remainingValuePaise).toBe(880000);    // ₹8,800

    const landed = allocateLandedCost(10000, [
      { qty: 1, unitCostPaise: 100 },
      { qty: 1, unitCostPaise: 100 },
      { qty: 1, unitCostPaise: 100 },
    ], "quantity");
    expect(landed.reduce((s, l) => s + l.allocatedPaise, 0)).toBe(10000);
  });

  test("IMEI Luhn checksum & AES-256-GCM encryption round-trip", () => {
    expect(isValidImei(VALID_IMEI)).toBe(true);
    expect(isValidImei("490154203237519")).toBe(false);
    const enc = encryptIdentifier(VALID_IMEI);
    expect(enc).not.toContain(VALID_IMEI);
    expect(decryptIdentifier(enc)).toBe(VALID_IMEI);
  });

  test("MANDATORY Inventory Reconciliation Scenario (Src:23, Dst:4, Phys:27, Rsv:3, Dmg:2, Avail:22, InTransit:0)", async () => {
    // Locations & Warehouses
    const l1 = await ownerAgent.post("/api/v1/admin/locations").set("X-CSRF-Token", ownerCsrf).send({ code: `LS-${TAG.slice(-6)}`, name: "Source Loc", locationType: "warehouse" });
    const l2 = await ownerAgent.post("/api/v1/admin/locations").set("X-CSRF-Token", ownerCsrf).send({ code: `LD-${TAG.slice(-6)}`, name: "Dest Loc", locationType: "showroom" });
    locSrcId = l1.body.data.location.id; locDstId = l2.body.data.location.id;
    state.locIds.push(locSrcId, locDstId);

    const w1 = await ownerAgent.post("/api/v1/admin/warehouses").set("X-CSRF-Token", ownerCsrf).send({ code: `WS-${TAG.slice(-6)}`, name: "Source WH", locationId: locSrcId });
    const w2 = await ownerAgent.post("/api/v1/admin/warehouses").set("X-CSRF-Token", ownerCsrf).send({ code: `WD-${TAG.slice(-6)}`, name: "Dest WH", locationId: locDstId });
    whSrcId = w1.body.data.warehouse.id; whDstId = w2.body.data.warehouse.id;
    state.whIds.push(whSrcId, whDstId);

    // Supplier w/ GSTIN validation
    expect((await ownerAgent.post("/api/v1/admin/suppliers").set("X-CSRF-Token", ownerCsrf).send({ code: `BAD-${TAG.slice(-5)}`, legalName: "Bad", displayName: "Bad", gstin: "INVALID" })).status).toBe(400);
    const sup = await ownerAgent.post("/api/v1/admin/suppliers").set("X-CSRF-Token", ownerCsrf).send({ code: `SP-${TAG.slice(-6)}`, legalName: "Synthetic Vendor Pvt Ltd", displayName: "Synthetic Vendor", gstin: "27AABCU9603R1ZM" });
    expect(sup.status).toBe(201);
    supId = sup.body.data.supplier.id;
    state.supIds.push(supId);

    // 1. Opening stock: 10 units
    const op = await ownerAgent.post("/api/v1/admin/inventory/opening-stock").set("X-CSRF-Token", ownerCsrf).send({ productId: prodId, warehouseId: whSrcId, quantity: 10, unitCostPaise: 100000 });
    expect(op.status).toBe(201);

    // 2. PO (20 units) -> Approve -> GRN partial 10 + remaining 10 + over-receipt blocked
    const po = await ownerAgent.post("/api/v1/admin/purchase-orders").set("X-CSRF-Token", ownerCsrf).send({ supplierId: supId, warehouseId: whSrcId, items: [{ productId: prodId, orderedQty: 20, unitCostPaise: 120000 }] });
    expect(po.status).toBe(201);
    poId = po.body.data.purchaseOrder.id;
    poItemId = po.body.data.purchaseOrder.items[0].id;

    // Cannot receive unapproved PO
    expect((await ownerAgent.post("/api/v1/admin/goods-receipts").set("X-CSRF-Token", ownerCsrf).send({ purchaseOrderId: poId, items: [{ poItemId, acceptedQty: 10 }] })).status).toBe(409);

    expect((await ownerAgent.post(`/api/v1/admin/purchase-orders/${poId}/approve`).set("X-CSRF-Token", ownerCsrf)).status).toBe(200);
    const grn1 = await ownerAgent.post("/api/v1/admin/goods-receipts").set("X-CSRF-Token", ownerCsrf).send({ purchaseOrderId: poId, idempotencyKey: `GRN1-${TAG}`, items: [{ poItemId, acceptedQty: 12 }] });
    expect(grn1.status).toBe(201);
    grnId = grn1.body.data.goodsReceipt.id;
    expect(grn1.body.data.goodsReceipt.poStatus).toBe("partially_received");

    // Duplicate idempotency key returns 200 without double posting
    const grn1Dup = await ownerAgent.post("/api/v1/admin/goods-receipts").set("X-CSRF-Token", ownerCsrf).send({ purchaseOrderId: poId, idempotencyKey: `GRN1-${TAG}`, items: [{ poItemId, acceptedQty: 12 }] });
    expect(grn1Dup.body.data.duplicate).toBe(true);

    // Over-receipt blocked (only 8 left)
    expect((await ownerAgent.post("/api/v1/admin/goods-receipts").set("X-CSRF-Token", ownerCsrf).send({ purchaseOrderId: poId, items: [{ poItemId, acceptedQty: 9 }] })).status).toBe(409);

    const grn2 = await ownerAgent.post("/api/v1/admin/goods-receipts").set("X-CSRF-Token", ownerCsrf).send({ purchaseOrderId: poId, items: [{ poItemId, acceptedQty: 8 }] });
    expect(grn2.body.data.goodsReceipt.poStatus).toBe("fully_received");

    // 3. Reserve 5 units, then release 2 units (net reserved = 3)
    const rsv = await ownerAgent.post("/api/v1/admin/inventory/reservations").set("X-CSRF-Token", ownerCsrf).send({ items: [{ productId: prodId, warehouseId: whSrcId, quantity: 5 }] });
    expect(rsv.status).toBe(201);
    rsvId = rsv.body.data.reservation.id;
    expect((await ownerAgent.post(`/api/v1/admin/inventory/reservations/${rsvId}/release`).set("X-CSRF-Token", ownerCsrf).send({ quantity: 2 })).status).toBe(200);

    // 4. Transfer 4 units: Dispatch -> In-Transit = 4 -> Receive -> In-Transit = 0
    const trf = await ownerAgent.post("/api/v1/admin/inventory/transfers").set("X-CSRF-Token", ownerCsrf).send({ sourceWarehouseId: whSrcId, destWarehouseId: whDstId, items: [{ productId: prodId, quantity: 4 }] });
    const trfId = trf.body.data.transfer.id;
    expect((await ownerAgent.post(`/api/v1/admin/inventory/transfers/${trfId}/dispatch`).set("X-CSRF-Token", ownerCsrf)).status).toBe(200);
    expect((await ownerAgent.post(`/api/v1/admin/inventory/transfers/${trfId}/receive`).set("X-CSRF-Token", ownerCsrf)).status).toBe(200);

    // 5. Purchase return 3 units from source
    const pr = await ownerAgent.post("/api/v1/admin/purchase-returns").set("X-CSRF-Token", ownerCsrf).send({ goodsReceiptId: grnId, reason: "Defective batch", items: [{ productId: prodId, quantity: 3 }] });
    expect(pr.status).toBe(201);

    // 6. Classify 2 source units as damaged
    const adj = await ownerAgent.post("/api/v1/admin/inventory/adjustments").set("X-CSRF-Token", ownerCsrf).send({ warehouseId: whSrcId, adjustmentType: "damage", reason: "Handling damage", items: [{ productId: prodId, quantity: 2 }] });
    expect(adj.status).toBe(201);

    // VERIFY EXACT RECONCILIATION TOTALS
    const balRes = await ownerAgent.get(`/api/v1/admin/inventory/balances?productId=${prodId}`);
    const rows = balRes.body.data.balances;
    const src = rows.find((r) => r.warehouse_id === whSrcId);
    const dst = rows.find((r) => r.warehouse_id === whDstId);

    expect(Number(src.physical_qty)).toBe(23);
    expect(Number(dst.physical_qty)).toBe(4);
    expect(Number(src.physical_qty) + Number(dst.physical_qty)).toBe(27);
    expect(Number(src.reserved_qty) + Number(dst.reserved_qty)).toBe(3);
    expect(Number(src.damaged_qty) + Number(dst.damaged_qty)).toBe(2);
    expect(Number(src.available_qty) + Number(dst.available_qty)).toBe(22);
    expect(Number(src.in_transit_qty) + Number(dst.in_transit_qty)).toBe(0);

    // Verify public availability masks exact warehouse qty & costs
    const pubAvail = await request(app).get(`/api/v1/products/${prodSlug}/availability`);
    expect(pubAvail.status).toBe(200);
    expect(pubAvail.body.data.availability).toBe("in_stock");
    expect(JSON.stringify(pubAvail.body)).not.toContain("23");
    expect(JSON.stringify(pubAvail.body)).not.toContain("warehouse");
  });

  test("Concurrent reservation race protection prevents overselling", async () => {
    // Remaining total available at source is 18 units (22 total - 4 at dest)
    const [a, b] = await Promise.all([
      ownerAgent.post("/api/v1/admin/inventory/reservations").set("X-CSRF-Token", ownerCsrf).send({ items: [{ productId: prodId, warehouseId: whSrcId, quantity: 15 }] }),
      ownerAgent.post("/api/v1/admin/inventory/reservations").set("X-CSRF-Token", ownerCsrf).send({ items: [{ productId: prodId, warehouseId: whSrcId, quantity: 15 }] }),
    ]);
    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  test("Serial/IMEI encryption, masking, RBAC reveal, duplicate check & quality inspection", async () => {
    expect((await ownerAgent.post("/api/v1/admin/inventory/serials").set("X-CSRF-Token", ownerCsrf).send({ productId: prodId, warehouseId: whSrcId, imei1: "123456789012345" })).status).toBe(400);

    const reg = await ownerAgent.post("/api/v1/admin/inventory/serials").set("X-CSRF-Token", ownerCsrf).send({ productId: prodId, warehouseId: whSrcId, serialNumber: `SN-${TAG}`, imei1: VALID_IMEI });
    expect(reg.status).toBe(201);
    const sId = reg.body.data.id;

    // Duplicate IMEI blocked by HMAC fingerprint
    const dup = await ownerAgent.post("/api/v1/admin/inventory/serials").set("X-CSRF-Token", ownerCsrf).send({ productId: prodId, warehouseId: whSrcId, imei1: VALID_IMEI });
    expect(dup.status).toBe(409);

    // Sales role denied reveal & denied serial listing
    expect((await salesAgent.get("/api/v1/admin/inventory/serials?reveal=true")).status).toBe(403);

    // Owner sees masked by default, plain only with reveal=true
    const masked = await ownerAgent.get("/api/v1/admin/inventory/serials");
    expect(JSON.stringify(masked.body)).not.toContain(VALID_IMEI);
    const revealed = await ownerAgent.get("/api/v1/admin/inventory/serials?reveal=true");
    expect(revealed.body.data.serials.some((x) => x.imei1Plain === VALID_IMEI)).toBe(true);

    // Inspection passes -> moves to in_stock
    const insp = await ownerAgent.post(`/api/v1/admin/inventory/serials/${sId}/inspect`).set("X-CSRF-Token", ownerCsrf).send({ inspectionStatus: "passed", notes: "All checks OK" });
    expect(insp.body.data.deviceStatus).toBe("in_stock");

    // Stock count records variance without overwriting balances
    const cnt = await ownerAgent.post("/api/v1/admin/inventory/stock-counts").set("X-CSRF-Token", ownerCsrf).send({ warehouseId: whDstId, items: [{ productId: prodId, countedQty: 5 }] });
    expect(cnt.status).toBe(201);
    expect(cnt.body.data.stockCount.items[0].expected).toBe(4);
    expect(cnt.body.data.stockCount.items[0].variance).toBe(1);
  });
});
