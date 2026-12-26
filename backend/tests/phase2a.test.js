process.env.NODE_ENV = "test";
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const {
  User,
  StaffProfile,
  Role,
  UserRole,
  AuthSession,
  AuditLog,
  BusinessSetting,
} = require("../src/models");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");
const { ADMIN_ROLES } = require("../src/permissions/rbacConstants");

const RUN_TAG = `p2a_${Date.now()}`;
const CUST_EMAIL = `${RUN_TAG}_cust@example.invalid`;
const CUST_PWD = "SafePass123";
const CUST_PWD_NEW = "NewSafePass456";

function extractCookie(setCookies = [], name) {
  for (const c of setCookies || []) {
    if (c.startsWith(`${name}=`)) {
      return c.split(";")[0].split("=").slice(1).join("=");
    }
  }
  return null;
}

describe("Neha Enterprises Phase 2A Backend Foundation (Dedicated Test DB)", () => {
  const app = createApp();
  const createdUserIds = [];

  async function createStaffWithRole(roleSlug) {
    const id = newId();
    const email = `${RUN_TAG}_${roleSlug}@example.invalid`;
    const pwd = `StaffPass_${roleSlug}1`;
    await User.create({
      id,
      fullName: `Test ${roleSlug}`,
      email,
      passwordHash: await hashPassword(pwd),
      userType: "staff",
      status: "active",
    });
    await StaffProfile.create({
      id: newId(),
      userId: id,
      employeeCode: `EMP-${RUN_TAG.slice(-6)}-${roleSlug}`.slice(0, 40),
      department: "QA",
      status: "active",
    });
    const role = await Role.findOne({ where: { slug: roleSlug } });
    await UserRole.create({ id: newId(), userId: id, roleId: role.id, status: "active" });
    createdUserIds.push(id);
    return { id, email, password: pwd };
  }

  afterAll(async () => {
    // Targeted cleanup ONLY for rows created by this test run — NEVER TRUNCATE or DROP.
    if (createdUserIds.length > 0) {
      await AuditLog.update({ actorUserId: null }, { where: { actorUserId: createdUserIds } });
      await AuthSession.destroy({ where: { userId: createdUserIds } });
      await UserRole.destroy({ where: { userId: createdUserIds } });
      await StaffProfile.destroy({ where: { userId: createdUserIds } });
      const { CustomerProfile, PasswordResetToken } = require("../src/models");
      await PasswordResetToken.destroy({ where: { userId: createdUserIds } });
      await CustomerProfile.destroy({ where: { userId: createdUserIds } });
      await User.destroy({ where: { id: createdUserIds } });
    }
    await closeDatabase();
  });

  test("Health & DB readiness confirm test database isolation", async () => {
    const h = await request(app).get("/api/v1/health");
    expect(h.status).toBe(200);
    expect(h.body.data.phase).toBe("2A");
    expect(h.body.data.providers.smsOtp.enabled).toBe(false);

    const r = await request(app).get("/api/v1/ready");
    expect(r.status).toBe(200);
    expect(r.body.data.database).toBe("neha_enterprises_test");
  });

  test("Public settings exclude sensitive keys", async () => {
    const res = await request(app).get("/api/v1/settings/public");
    expect(res.status).toBe(200);
    const keys = res.body.data.settings.map((s) => s.key);
    expect(keys).toContain("business.tagline");
    expect(keys).not.toContain("business.gstin");
  });

  test("All 9 roles, 152 permissions, and settings are seeded idempotently", async () => {
    const [[rc]] = await sequelize.query("SELECT COUNT(*) AS c FROM roles");
    const [[pc]] = await sequelize.query("SELECT COUNT(*) AS c FROM permissions");
    const [[sc]] = await sequelize.query("SELECT COUNT(*) AS c FROM business_settings");
    expect(Number(rc.c)).toBe(9);
    expect(Number(pc.c)).toBe(152);
    expect(Number(sc.c)).toBeGreaterThanOrEqual(14);
  });

  test("Customer registration rejects mass assignment, hashes password & sets HttpOnly cookie", async () => {
    const badMass = await request(app).post("/api/v1/auth/register").send({
      fullName: "Attacker",
      email: `${RUN_TAG}_bad@example.invalid`,
      password: CUST_PWD,
      userType: "staff",
    });
    expect(badMass.status).toBe(400);

    const okRes = await request(app).post("/api/v1/auth/register").send({
      fullName: "Synthetic Customer",
      email: CUST_EMAIL,
      mobile: "9" + String(Date.now()).slice(-9),
      password: CUST_PWD,
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.user.passwordHash).toBeUndefined();
    expect(okRes.body.data.user.customerProfile.promoConsent).toBe(false);
    createdUserIds.push(okRes.body.data.user.id);

    const setCookies = okRes.headers["set-cookie"] || [];
    const sidHeader = setCookies.find((c) => c.startsWith("neha_cust_sid="));
    expect(sidHeader).toMatch(/HttpOnly/i);
    expect(extractCookie(setCookies, "neha_cust_csrf")).toBeTruthy();

    // Confirm hashed in DB
    const dbUser = await User.scope("withSecret").findByPk(okRes.body.data.user.id);
    expect(dbUser.passwordHash).not.toBe(CUST_PWD);
    expect(dbUser.passwordHash.startsWith("$2")).toBe(true);

    // Duplicate blocked
    const dup = await request(app).post("/api/v1/auth/register").send({
      fullName: "Dup",
      email: CUST_EMAIL,
      password: CUST_PWD,
    });
    expect(dup.status).toBe(409);
  });

  test("SQL injection attempt & invalid login fail cleanly with uniform error", async () => {
    const sqli = await request(app).post("/api/v1/auth/login").send({
      identifier: "' OR '1'='1",
      password: "wrong",
    });
    expect(sqli.status).toBe(401);
    expect(sqli.body.error.message).toBe("Invalid credentials.");
  });

  test("Customer session works for /auth/me, enforces CSRF on mutations, revokes other sessions on password change", async () => {
    const agent1 = request.agent(app);
    const login1 = await agent1.post("/api/v1/auth/login").send({ identifier: CUST_EMAIL, password: CUST_PWD });
    expect(login1.status).toBe(200);
    const csrf1 = login1.body.data.session.csrfToken;

    const agent2 = request.agent(app);
    const login2 = await agent2.post("/api/v1/auth/login").send({ identifier: CUST_EMAIL, password: CUST_PWD });
    expect(login2.status).toBe(200);

    // Customer session cannot access admin APIs
    const cross = await agent1.get("/api/v1/admin/roles");
    expect(cross.status).toBe(401);

    // Missing CSRF blocked on PATCH
    const noCsrf = await agent1.patch("/api/v1/account/profile").send({ fullName: "No CSRF" });
    expect(noCsrf.status).toBe(403);

    // Valid CSRF succeeds
    const updated = await agent1
      .patch("/api/v1/account/profile")
      .set("X-CSRF-Token", csrf1)
      .send({ fullName: "Updated Synthetic Customer", promoConsent: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.user.fullName).toBe("Updated Synthetic Customer");

    // Password change revokes agent2
    const changed = await agent1
      .post("/api/v1/auth/change-password")
      .set("X-CSRF-Token", csrf1)
      .send({ currentPassword: CUST_PWD, newPassword: CUST_PWD_NEW });
    expect(changed.status).toBe(200);

    const check2 = await agent2.get("/api/v1/auth/me");
    expect(check2.status).toBe(401);

    // Logout revokes agent1
    const out = await agent1.post("/api/v1/auth/logout").set("X-CSRF-Token", csrf1);
    expect(out.status).toBe(200);
    expect((await agent1.get("/api/v1/auth/me")).status).toBe(401);
  });

  test("Admin RBAC across roles, field-level restrictions, privilege escalation & final owner protection", async () => {
    const owner = await createStaffWithRole("super-admin");
    const adminUser = await createStaffWithRole("admin");
    const sales = await createStaffWithRole("sales");
    const accountant = await createStaffWithRole("accountant");

    // Customer cannot log in via admin login endpoint
    const custAsAdmin = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ identifier: CUST_EMAIL, password: CUST_PWD_NEW });
    expect(custAsAdmin.status).toBe(403);

    // Sales login & restrictions
    const salesAgent = request.agent(app);
    const sLogin = await salesAgent.post("/api/v1/admin/auth/login").send({ identifier: sales.email, password: sales.password });
    expect(sLogin.status).toBe(200);
    expect((await salesAgent.get("/api/v1/admin/access/finance")).status).toBe(403);
    const sPrice = await salesAgent.get("/api/v1/admin/access/pricing");
    expect(sPrice.status).toBe(200);
    expect(sPrice.body.data.canViewCostAndMargins).toBe(false);
    expect((await salesAgent.get("/api/v1/admin/roles")).status).toBe(403);

    // Accountant allowed finance + cost margins, blocked from roles
    const accAgent = request.agent(app);
    await accAgent.post("/api/v1/admin/auth/login").send({ identifier: accountant.email, password: accountant.password });
    expect((await accAgent.get("/api/v1/admin/access/finance")).status).toBe(200);
    const aPrice = await accAgent.get("/api/v1/admin/access/pricing");
    expect(aPrice.body.data.canViewCostAndMargins).toBe(true);
    expect((await accAgent.get("/api/v1/admin/audit-logs")).status).toBe(200);

    // Admin cannot escalate to super-admin
    const admAgent = request.agent(app);
    const admLogin = await admAgent.post("/api/v1/admin/auth/login").send({ identifier: adminUser.email, password: adminUser.password });
    const esc = await admAgent
      .post("/api/v1/admin/roles/assign")
      .set("X-CSRF-Token", admLogin.body.data.session.csrfToken)
      .send({ userId: sales.id, roleSlug: "super-admin" });
    expect(esc.status).toBe(403);

    // Sensitive setting masked for Admin
    const admSettings = await admAgent.get("/api/v1/admin/settings");
    const gstinRow = admSettings.body.data.settings.find((s) => s.key === "business.gstin");
    expect(gstinRow.value).toBe("[RESTRICTED]");

    // Owner sees full roles, settings & cannot revoke final active super-admin
    const ownerAgent = request.agent(app);
    const oLogin = await ownerAgent.post("/api/v1/admin/auth/login").send({ identifier: owner.email, password: owner.password });
    const oCsrf = oLogin.body.data.session.csrfToken;
    const rolesRes = await ownerAgent.get("/api/v1/admin/roles");
    expect(rolesRes.status).toBe(200);
    expect(rolesRes.body.data.roles.length).toBe(ADMIN_ROLES.length);

    // Final owner protection (only if this owner is the lone active super-admin in test DB)
    const ownerRoleId = (await Role.findOne({ where: { slug: "super-admin" } })).id;
    const superAdminCount = await UserRole.count({ where: { roleId: ownerRoleId, status: "active" } });
    if (superAdminCount === 1) {
      const revokeSelf = await ownerAgent
        .post("/api/v1/admin/roles/revoke")
        .set("X-CSRF-Token", oCsrf)
        .send({ userId: owner.id, roleSlug: "super-admin" });
      expect(revokeSelf.status).toBe(409);
    }

    // Verify audit logs recorded & never expose passwords or allow DELETE
    const aud = await ownerAgent.get("/api/v1/admin/audit-logs?limit=20");
    expect(aud.status).toBe(200);
    expect(JSON.stringify(aud.body)).not.toContain(owner.password);
    expect(JSON.stringify(aud.body)).not.toContain("passwordHash");
    expect((await ownerAgent.delete("/api/v1/admin/audit-logs").set("X-CSRF-Token", oCsrf)).status).toBe(404);
  });

  test("Expired session is rejected cleanly", async () => {
    const expiredToken = "expired_dummy_token_for_test_only";
    const { hashToken } = require("../src/utils/crypto");
    const u = await createStaffWithRole("support");
    await AuthSession.create({
      id: newId(),
      userId: u.id,
      context: "admin",
      tokenHash: hashToken(expiredToken),
      csrfTokenHash: hashToken("csrf"),
      expiresAt: new Date(Date.now() - 60000),
      status: "active",
    });
    const res = await request(app)
      .get("/api/v1/admin/auth/me")
      .set("Cookie", [`neha_adm_sid=${expiredToken}`]);
    expect(res.status).toBe(401);
  });

  test("Rate limiter returns 429 on repeated auth hits", async () => {
    let saw429 = false;
    for (let i = 0; i < 30; i += 1) {
      const r = await request(app).post("/api/v1/auth/forgot-password").send({ identifier: "nobody@example.invalid" });
      if (r.status === 429) {
        saw429 = true;
        break;
      }
    }
    expect(saw429).toBe(true);
  });
});
