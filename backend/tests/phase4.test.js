process.env.NODE_ENV = "test";
const ExcelJS = require("exceljs");
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const { validateProductionEnv } = require("../src/config/validateProductionEnv");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const { Category, Product, ProductPrice, ImportJob } = require("../src/models/catalogue");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");

const TAG = `p4_${Date.now()}`;

describe("Neha Enterprises Phase 4 Production Env, System Health, Synthetic Excel Import & Load Probe", () => {
  const app = createApp();
  const createdUsers = [];
  let ownerAgent, ownerCsrf, salesAgent, catSlug, catId;

  async function createStaff(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass4_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `P4-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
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

    catSlug = `${TAG.replace(/_/g, "-")}-cat`;
    const cat = await Category.create({ id: newId(), name: `Cat ${TAG}`, slug: catSlug, status: "active" });
    catId = cat.id;
  });

  afterAll(async () => {
    const prods = await Product.findAll({ where: { categoryId: catId } });
    for (const p of prods) {
      await ProductPrice.destroy({ where: { productId: p.id } });
      await p.destroy();
    }
    await ImportJob.destroy({ where: { filename: "synthetic_p4.xlsx" } }).catch(() => {});
    if (catId) await Category.destroy({ where: { id: catId } });
    for (const uid of createdUsers) {
      await AuthSession.destroy({ where: { userId: uid } });
      await AuditLog.destroy({ where: { actorUserId: uid } });
      await UserRole.destroy({ where: { userId: uid } });
      await StaffProfile.destroy({ where: { userId: uid } });
      await User.destroy({ where: { id: uid } });
    }
    await closeDatabase();
  });

  test("1. validateProductionEnv rejects unsafe production configs & accepts hardened config", () => {
    const bad = validateProductionEnv({
      NODE_ENV: "production",
      DB_HOST: "127.0.0.1",
      DB_PORT: "3306",
      DB_NAME: "neha_enterprises_dev",
      DB_USER: "root",
      DB_PASSWORD: "CHANGE_ME",
      ALLOWED_ORIGINS: "*",
      COOKIE_SECURE: "false",
      SERIAL_ENC_KEY: "short",
      SERIAL_HMAC_KEY: "short",
      PAYMENT_WEBHOOK_SECRET: "short",
      ENABLE_SWAGGER: "true",
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(7);

    const good = validateProductionEnv({
      NODE_ENV: "production",
      DB_HOST: "127.0.0.1",
      DB_PORT: "3306",
      DB_NAME: "neha_enterprises_prod",
      DB_USER: "neha_prod_app",
      DB_PASSWORD: "Str0ng!RandomDbPassword99",
      ALLOWED_ORIGINS: "https://shop.example.invalid",
      COOKIE_SECURE: "true",
      SERIAL_ENC_KEY: "a".repeat(64),
      SERIAL_HMAC_KEY: "b".repeat(64),
      PAYMENT_WEBHOOK_SECRET: "c".repeat(64),
      ENABLE_SWAGGER: "false",
    });
    expect(good.ok).toBe(true);
    expect(good.errors).toEqual([]);
  });

  test("2. System Health telemetry enforces RBAC & exposes zero secrets", async () => {
    expect((await salesAgent.get("/api/v1/admin/system/health")).status).toBe(403);
    const res = await ownerAgent.get("/api/v1/admin/system/health");
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("healthy");
    expect(res.body.data.database.ok).toBe(true);
    expect(res.body.data.queues).toBeDefined();
    const raw = JSON.stringify(res.body);
    expect(raw).not.toMatch(/DB_PASSWORD|SERIAL_ENC_KEY|SERIAL_HMAC_KEY|PAYMENT_WEBHOOK_SECRET/i);
  });

  test("3. Full synthetic .xlsx cycle: inspect -> preview -> commit -> duplicate re-import blocked", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Products");
    ws.addRow(["sku", "title", "slug", "category_slug", "brand_slug", "selling_price_rupees", "mrp_rupees", "purchase_cost_rupees"]);
    const sku = `P4-XLS-${TAG.slice(-5)}`;
    ws.addRow([sku, `Synthetic Phone ${TAG}`, `${TAG.replace(/_/g, "-")}-phone`, catSlug, "", 15000, 18000, 12000]);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());

    // 3a. Read-only inspect
    const insp = await ownerAgent.post("/api/v1/admin/onboarding/import/inspect")
      .set("X-CSRF-Token", ownerCsrf)
      .attach("file", buf, { filename: "synthetic_p4.xlsx", contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    expect(insp.status).toBe(200);
    expect(insp.body.data.sheets[0].name).toBe("Products");
    expect(insp.body.data.sheets[0].rowCount).toBe(1);

    // 3b. Preview (zero DB mutations)
    const prev = await ownerAgent.post("/api/v1/admin/products/import")
      .set("X-CSRF-Token", ownerCsrf)
      .field("mode", "preview")
      .attach("file", buf, { filename: "synthetic_p4.xlsx", contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    expect(prev.status).toBe(200);
    expect(await Product.count({ where: { sku } })).toBe(0);

    // 3c. Commit (creates product)
    const comm = await ownerAgent.post("/api/v1/admin/products/import")
      .set("X-CSRF-Token", ownerCsrf)
      .field("mode", "commit")
      .attach("file", buf, { filename: "synthetic_p4.xlsx", contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    expect([200, 201]).toContain(comm.status);
    expect(await Product.count({ where: { sku } })).toBe(1);

    // 3d. Re-import same file -> duplicate SKU rejected with 422 (idempotent)
    const dup = await ownerAgent.post("/api/v1/admin/products/import")
      .set("X-CSRF-Token", ownerCsrf)
      .field("mode", "commit")
      .attach("file", buf, { filename: "synthetic_p4.xlsx", contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    expect(dup.status).toBe(422);
    expect(await Product.count({ where: { sku } })).toBe(1);
  });

  test("4. In-process concurrent load probe (30 parallel health checks)", async () => {
    const latencies = [];
    const results = await Promise.all(
      Array.from({ length: 30 }, async () => {
        const t0 = Date.now();
        const r = await request(app).get("/api/v1/health");
        latencies.push(Date.now() - t0);
        return r.status;
      })
    );
    latencies.sort((a, b) => a - b);
    const errors = results.filter((s) => s !== 200).length;
    const avgMs = Math.round(latencies.reduce((s, n) => s + n, 0) / latencies.length);
    const p95Ms = latencies[Math.floor(latencies.length * 0.95) - 1] || latencies[latencies.length - 1];
    console.log("PHASE4_LOAD_PROBE:", JSON.stringify({ requests: 30, errors, avgMs, p95Ms, maxMs: latencies[latencies.length - 1] }));
    expect(errors).toBe(0);
  });
});
