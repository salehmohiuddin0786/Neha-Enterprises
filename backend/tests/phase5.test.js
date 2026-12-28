process.env.NODE_ENV = "test";
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const { Category, Product } = require("../src/models/catalogue");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");

const TAG = `p5_${Date.now()}`;

function stats(latencies) {
  const s = [...latencies].sort((a, b) => a - b);
  const pct = (p) => s[Math.max(0, Math.ceil((p / 100) * s.length) - 1)] || 0;
  return {
    count: s.length,
    avgMs: Math.round(s.reduce((a, b) => a + b, 0) / Math.max(1, s.length)),
    p50Ms: pct(50),
    p95Ms: pct(95),
    p99Ms: pct(99),
    maxMs: s[s.length - 1] || 0,
  };
}

describe("Neha Enterprises Phase 5 Business Load, 10-Way Concurrency Race & Security Regression", () => {
  const app = createApp();
  const createdUsers = [];
  let ownerAgent, ownerCsrf, salesAgent, locId, whId, catId, prodId;

  async function createStaff(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass5_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `P5-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
    const role = await Role.findOne({ where: { slug: roleSlug } });
    await UserRole.create({ id: newId(), userId: id, roleId: role.id, status: "active" });
    createdUsers.push(id);
    const agent = request.agent(app);
    const r = await agent.post("/api/v1/admin/auth/login").send({ identifier: email, password: pwd });
    return { agent, csrf: r.body.data.session.csrfToken };
  }

  beforeAll(async () => {
    const o = await createStaff("super-admin");
    ownerAgent = o.agent; ownerCsrf = o.csrf;
    const s = await createStaff("sales");
    salesAgent = s.agent;

    const loc = await ownerAgent.post("/api/v1/admin/locations").set("X-CSRF-Token", ownerCsrf).send({ code: `L5-${TAG.slice(-5)}`, name: "P5 Loc", locationType: "warehouse" });
    locId = loc.body.data.location.id;
    const wh = await ownerAgent.post("/api/v1/admin/warehouses").set("X-CSRF-Token", ownerCsrf).send({ code: `W5-${TAG.slice(-5)}`, name: "P5 WH", locationId: locId });
    whId = wh.body.data.warehouse.id;
    const cat = await Category.create({ id: newId(), name: `Cat ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-c`, status: "active" });
    catId = cat.id;
    const prod = await Product.create({ id: newId(), sku: `SKU-${TAG}`, title: `Item ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-i`, categoryId: catId, status: "active" });
    prodId = prod.id;
    await ownerAgent.post("/api/v1/admin/inventory/opening-stock").set("X-CSRF-Token", ownerCsrf).send({
      idempotencyKey: `op5:${TAG}`, warehouseId: whId, productId: prodId, quantity: 5, unitCostPaise: 10000,
    });
  });

  afterAll(async () => {
    const del = (sql, r) => sequelize.query(sql, { replacements: r }).catch(() => {});
    await del("DELETE FROM stock_reservation_items WHERE product_id = ?", [prodId]);
    await del("DELETE FROM stock_reservations WHERE purpose LIKE ?", [`%${TAG}%`]);
    await del("DELETE FROM stock_movements WHERE product_id = ?", [prodId]);
    await del("DELETE FROM stock_balances WHERE product_id = ?", [prodId]);
    await del("DELETE FROM products WHERE id = ?", [prodId]);
    await del("DELETE FROM categories WHERE id = ?", [catId]);
    await del("DELETE FROM warehouses WHERE id = ?", [whId]);
    await del("DELETE FROM locations WHERE id = ?", [locId]);
    for (const uid of createdUsers) {
      await AuthSession.destroy({ where: { userId: uid } });
      await AuditLog.destroy({ where: { actorUserId: uid } });
      await UserRole.destroy({ where: { userId: uid } });
      await StaffProfile.destroy({ where: { userId: uid } });
      await User.destroy({ where: { id: uid } });
    }
    await closeDatabase();
  });

  test("1. Security regression: RBAC, missing CSRF, unauth 401, SQLi & XSS safety", async () => {
    expect((await request(app).get("/api/v1/admin/dashboard/summary")).status).toBe(401);
    expect((await salesAgent.get("/api/v1/admin/finance/trial-balance")).status).toBe(403);
    expect((await salesAgent.get("/api/v1/admin/system/health")).status).toBe(403);
    expect((await salesAgent.get("/api/v1/admin/onboarding/wizard")).status).toBe(403);

    // Missing CSRF token on mutating admin POST must fail 403
    const noCsrf = await ownerAgent.post("/api/v1/admin/finance/accounts/init");
    expect(noCsrf.status).toBe(403);

    // SQLi attempt in public search/listing must be safely parameterized
    const sqli = await request(app).get("/api/v1/products?q=' OR 1=1 --");
    expect(sqli.status).toBe(200);
    expect(Array.isArray(sqli.body.data.products)).toBe(true);

    // XSS payload in public search must return JSON safely without crashing
    const xss = await request(app).get("/api/v1/products?q=%3Cscript%3Ealert(1)%3C/script%3E");
    expect(xss.status).toBe(200);
  });

  test("2. 10-way concurrent stock reservation race: EXACTLY 1 succeeds, 9 rejected (zero oversell!)", async () => {
    const attempts = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        ownerAgent
          .post("/api/v1/admin/inventory/reservations")
          .set("X-CSRF-Token", ownerCsrf)
          .send({
            idempotencyKey: `race5:${TAG}:${idx}`,
            purpose: `race-${TAG}-${idx}`,
            items: [{ warehouseId: whId, productId: prodId, quantity: 5 }],
            expiresMinutes: 10,
          })
      )
    );
    const created = attempts.filter((r) => r.status === 201).length;
    const conflicts = attempts.filter((r) => r.status === 409).length;
    console.log("PHASE5_10WAY_RACE:", JSON.stringify({ statuses: attempts.map((r) => r.status), created, conflicts }));
    expect(created).toBe(1);
    expect(conflicts).toBe(9);

    const [[bal]] = await sequelize.query(
      "SELECT physical_qty, reserved_qty, available_qty FROM stock_balances WHERE product_id = ? AND warehouse_id = ?",
      { replacements: [prodId, whId] }
    );
    expect(Number(bal.physical_qty)).toBe(5);
    expect(Number(bal.reserved_qty)).toBe(5);
    expect(Number(bal.available_qty)).toBe(0);
  });

  test("3. Real business-operation load tests at 10, 30, 50 & 100 concurrent requests", async () => {
    const report = {};
    const levels = [10, 30, 50, 100];

    for (const lvl of levels) {
      const lats = [];
      const tStart = Date.now();
      const res = await Promise.all(
        Array.from({ length: lvl }, async () => {
          const t0 = Date.now();
          const r = await request(app).get("/api/v1/products");
          lats.push(Date.now() - t0);
          return r.status;
        })
      );
      const wallMs = Math.max(1, Date.now() - tStart);
      const errors = res.filter((s) => s !== 200).length;
      report[`products_${lvl}`] = { ...stats(lats), errors, rps: Math.round((lvl * 1000) / wallMs) };
      expect(errors).toBe(0);
    }

    // Authenticated business aggregations at concurrency 20
    for (const [label, path] of [
      ["categories_30", "/api/v1/categories"],
      ["dashboard_20", "/api/v1/admin/dashboard/summary"],
      ["trial_balance_20", "/api/v1/admin/finance/trial-balance"],
    ]) {
      const n = Number(label.split("_").pop());
      const lats = [];
      const tStart = Date.now();
      const client = label.startsWith("categories") ? request(app) : ownerAgent;
      const res = await Promise.all(
        Array.from({ length: n }, async () => {
          const t0 = Date.now();
          const r = await client.get(path);
          lats.push(Date.now() - t0);
          return r.status;
        })
      );
      const wallMs = Math.max(1, Date.now() - tStart);
      const errors = res.filter((s) => s !== 200).length;
      report[label] = { ...stats(lats), errors, rps: Math.round((n * 1000) / wallMs) };
      expect(errors).toBe(0);
    }

    console.log("PHASE5_BUSINESS_LOAD:", JSON.stringify(report));
  }, 30000);
});
