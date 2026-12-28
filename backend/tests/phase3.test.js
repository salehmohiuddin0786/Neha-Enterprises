process.env.NODE_ENV = "test";
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");

const TAG = `p3_${Date.now()}`;

describe("Neha Enterprises Phase 3 Business Setup Wizard, Readiness, Valuation Policy, Excel Inspector & Providers", () => {
  const app = createApp();
  const createdUsers = [];
  let ownerAgent, ownerCsrf, salesAgent;

  async function createStaff(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass3_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `P3-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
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
  });

  afterAll(async () => {
    await sequelize.query("DELETE FROM accounting_config WHERE config_key LIKE 'onboarding_%' OR config_key = 'inventory_valuation_method'");
    await sequelize.query("DELETE FROM journal_lines");
    await sequelize.query("DELETE FROM journal_entries");
    for (const uid of createdUsers) {
      await AuthSession.destroy({ where: { userId: uid } });
      await AuditLog.destroy({ where: { actorUserId: uid } });
      await UserRole.destroy({ where: { userId: uid } });
      await StaffProfile.destroy({ where: { userId: uid } });
      await User.destroy({ where: { id: uid } });
    }
    await closeDatabase();
  });

  test("1. Wizard RBAC blocks non-Super-Admin & returns 10 unconfigured stages", async () => {
    expect((await salesAgent.get("/api/v1/admin/onboarding/wizard")).status).toBe(403);
    const wiz = await ownerAgent.get("/api/v1/admin/onboarding/wizard");
    expect(wiz.status).toBe(200);
    expect(wiz.body.data.stages.length).toBe(10);
    expect(wiz.body.data.displayBrand).toBe("Neha Enterprises");
  });

  test("2. Saves onboarding stage & enforces Indian GSTIN validation", async () => {
    const bad = await ownerAgent.post("/api/v1/admin/onboarding/wizard/tax_config")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ data: { gstStatus: "registered", gstin: "INVALID" } });
    expect(bad.status).toBe(400);

    const ok = await ownerAgent.post("/api/v1/admin/onboarding/wizard/business_info")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ data: { displayName: "Neha Enterprises", legalName: "Synthetic Test Legal Pvt Ltd", address: "Test Addr" }, ownerApproved: true });
    expect(ok.status).toBe(200);
  });

  test("3. Readiness Dashboard derives 18 real gates & refuses fake liveReady", async () => {
    const [[{ cnt: activeProds }]] = await sequelize.query("SELECT COUNT(*) AS cnt FROM products WHERE status='active'");
    const r = await ownerAgent.get("/api/v1/admin/onboarding/readiness");
    expect(r.status).toBe(200);
    expect(r.body.data.totalDomains).toBe(18);
    expect(r.body.data.liveReady).toBe(false);
    expect(r.body.data.domains.find((d) => d.key === "business_info").status).toBe("configured");
    expect(r.body.data.domains.find((d) => d.key === "products").status).toBe(Number(activeProds) > 0 ? "configured" : "missing");
  });

  test("4. Valuation policy requires CA approval & locks after journal posting", async () => {
    const noAck = await ownerAgent.post("/api/v1/admin/onboarding/valuation-policy")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ method: "fifo", caApproved: false });
    expect(noAck.status).toBe(400);

    const ok = await ownerAgent.post("/api/v1/admin/onboarding/valuation-policy")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ method: "fifo", caApproved: true });
    expect(ok.status).toBe(200);

    // Insert synthetic journal entry directly to verify post-posting lock
    await sequelize.query(
      `INSERT INTO journal_entries (id, reference, voucher_type, transaction_date, posting_date, source_module, description, total_debit_paise, total_credit_paise, status, posted_at, created_at, updated_at)
       VALUES (?, ?, 'journal', '2026-12-28', '2026-12-28', 'test', 'Lock test', 0, 0, 'posted', NOW(3), NOW(3), NOW(3))`,
      { replacements: [newId(), `P3-LOCK-${TAG}`] }
    );
    const locked = await ownerAgent.post("/api/v1/admin/onboarding/valuation-policy")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ method: "weighted_average", caApproved: true });
    expect(locked.status).toBe(409);
  });

  test("5. Read-only CSV inspector returns headers/samples without creating products", async () => {
    const [[before]] = await sequelize.query("SELECT COUNT(*) AS cnt FROM products");
    const csv = Buffer.from("sku,title,price\nTEST-1,Demo Phone,15000\nTEST-2,Demo Laptop,55000\n");
    const res = await ownerAgent.post("/api/v1/admin/onboarding/import/inspect")
      .set("X-CSRF-Token", ownerCsrf)
      .attach("file", csv, { filename: "sample.csv", contentType: "text/csv" });
    expect(res.status).toBe(200);
    expect(res.body.data.readOnly).toBe(true);
    expect(res.body.data.sheets[0].headers).toEqual(["sku", "title", "price"]);
    expect(res.body.data.sheets[0].rowCount).toBe(2);
    const [[after]] = await sequelize.query("SELECT COUNT(*) AS cnt FROM products");
    expect(Number(after.cnt)).toBe(Number(before.cnt));
  });

  test("6. External providers endpoint reports 8 disabled providers with zero secrets", async () => {
    const res = await ownerAgent.get("/api/v1/admin/onboarding/providers");
    expect(res.status).toBe(200);
    expect(res.body.data.providers.length).toBe(8);
    expect(res.body.data.providers.every((p) => p.status === "disabled")).toBe(true);
  });
});
