process.env.NODE_ENV = "test";
const request = require("supertest");
const { createApp } = require("../src/app");
const { closeDatabase } = require("../src/config/database");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const {
  Category,
  Brand,
  Product,
  ProductVariant,
  ProductPrice,
  ProductPriceHistory,
  ProductMedia,
  MediaAsset,
  ProductSlugHistory,
  CmsPage,
  CmsRevision,
  CmsBanner,
  Advertisement,
  OfferCoupon,
  ImportJob,
} = require("../src/models/catalogue");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");
const { calculatePricingFromPaise } = require("../src/services/pricingCalcService");

const TAG = `p2b_${Date.now()}`;

// Minimal valid 1x1 PNG binary (authentic magic bytes!)
const VALID_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
  "hex"
);

describe("Neha Enterprises Phase 2B Catalogue, Pricing, Media, Import/Export & CMS", () => {
  const app = createApp();
  const cleanup = { userIds: [], prodIds: [], catIds: [], brandIds: [], mediaIds: [], bannerIds: [], adIds: [], offerIds: [], pageIds: [] };
  let ownerAgent;
  let ownerCsrf;
  let salesAgent;
  let salesCsrf;
  let testCatId;
  let testCatSlug;
  let testChildCatId;
  let testBrandId;
  let testProdId;
  let testMediaId;

  async function loginRole(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass2B_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `2B-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
    const role = await Role.findOne({ where: { slug: roleSlug } });
    await UserRole.create({ id: newId(), userId: id, roleId: role.id, status: "active" });
    cleanup.userIds.push(id);

    const agent = request.agent(app);
    const res = await agent.post("/api/v1/admin/auth/login").send({ identifier: email, password: pwd });
    return { agent, csrf: res.body.data.session.csrfToken };
  }

  beforeAll(async () => {
    const o = await loginRole("super-admin");
    ownerAgent = o.agent; ownerCsrf = o.csrf;
    const s = await loginRole("sales");
    salesAgent = s.agent; salesCsrf = s.csrf;
  });

  afterAll(async () => {
    // Targeted cleanup of ONLY rows created in this test run
    if (cleanup.prodIds.length) {
      await ProductMedia.destroy({ where: { productId: cleanup.prodIds } });
      await ProductPriceHistory.destroy({ where: { productId: cleanup.prodIds } });
      await ProductPrice.destroy({ where: { productId: cleanup.prodIds } });
      await ProductSlugHistory.destroy({ where: { productId: cleanup.prodIds } });
      await ProductVariant.destroy({ where: { productId: cleanup.prodIds } });
      await Product.destroy({ where: { id: cleanup.prodIds } });
    }
    if (cleanup.bannerIds.length) await CmsBanner.destroy({ where: { id: cleanup.bannerIds } });
    if (cleanup.adIds.length) await Advertisement.destroy({ where: { id: cleanup.adIds } });
    if (cleanup.offerIds.length) await OfferCoupon.destroy({ where: { id: cleanup.offerIds } });
    if (cleanup.pageIds.length) {
      await CmsRevision.destroy({ where: { entityId: cleanup.pageIds } });
      await CmsPage.destroy({ where: { id: cleanup.pageIds } });
    }
    if (cleanup.mediaIds.length) await MediaAsset.destroy({ where: { id: cleanup.mediaIds } });
    if (cleanup.catIds.length) {
      for (const cid of cleanup.catIds.slice().reverse()) {
        await Category.destroy({ where: { id: cid } });
      }
    }
    if (cleanup.brandIds.length) await Brand.destroy({ where: { id: cleanup.brandIds } });
    await ImportJob.destroy({ where: { createdBy: cleanup.userIds } });
    if (cleanup.userIds.length) {
      await AuditLog.update({ actorUserId: null }, { where: { actorUserId: cleanup.userIds } });
      await AuthSession.destroy({ where: { userId: cleanup.userIds } });
      await UserRole.destroy({ where: { userId: cleanup.userIds } });
      await StaffProfile.destroy({ where: { userId: cleanup.userIds } });
      await User.destroy({ where: { id: cleanup.userIds } });
    }
    await closeDatabase();
  });

  test("Pricing engine keeps margin % distinct from markup % & validates boundaries", () => {
    const res = calculatePricingFromPaise({ purchaseCostPaise: 100000, sellingPricePaise: 125000, mrpPaise: 150000 });
    expect(res.valid).toBe(true);
    expect(res.grossMarginPercent).toBe(20); // 25k / 125k
    expect(res.markupPercent).toBe(25);      // 25k / 100k
    expect(calculatePricingFromPaise({ sellingPricePaise: 160000, mrpPaise: 150000 }).valid).toBe(false);
    expect(calculatePricingFromPaise({ purchaseCostPaise: 100000, sellingPricePaise: 90000 }).requiresApproval).toBe(true);
  });

  test("Category CRUD, duplicate slug block & circular hierarchy prevention", async () => {
    const root = await ownerAgent.post("/api/v1/admin/categories").set("X-CSRF-Token", ownerCsrf).send({ name: `Root ${TAG}`, slug: `${TAG}-root` });
    expect(root.status).toBe(201);
    testCatId = root.body.data.category.id;
    testCatSlug = root.body.data.category.slug;
    cleanup.catIds.push(testCatId);

    const dup = await ownerAgent.post("/api/v1/admin/categories").set("X-CSRF-Token", ownerCsrf).send({ name: "Dup", slug: `${TAG}-root` });
    expect(dup.status).toBe(409);

    const child = await ownerAgent.post("/api/v1/admin/categories").set("X-CSRF-Token", ownerCsrf).send({ name: `Child ${TAG}`, slug: `${TAG}-child`, parentId: testCatId });
    expect(child.status).toBe(201);
    testChildCatId = child.body.data.category.id;
    cleanup.catIds.push(testChildCatId);

    // Circular relationship: root -> child -> root MUST be blocked
    const cycle = await ownerAgent.patch(`/api/v1/admin/categories/${testCatId}`).set("X-CSRF-Token", ownerCsrf).send({ parentId: testChildCatId });
    expect(cycle.status).toBe(400);
  });

  test("Brand CRUD, duplicate guard & unsafe URL rejection", async () => {
    const badUrl = await ownerAgent.post("/api/v1/admin/brands").set("X-CSRF-Token", ownerCsrf).send({ name: `Bad ${TAG}`, websiteUrl: "javascript:alert(1)" });
    expect(badUrl.status).toBe(400);

    const br = await ownerAgent.post("/api/v1/admin/brands").set("X-CSRF-Token", ownerCsrf).send({ name: `Brand ${TAG}`, slug: `${TAG}-brand` });
    expect(br.status).toBe(201);
    testBrandId = br.body.data.brand.id;
    cleanup.brandIds.push(testBrandId);

    const dup = await ownerAgent.post("/api/v1/admin/brands").set("X-CSRF-Token", ownerCsrf).send({ name: `Brand ${TAG}` });
    expect(dup.status).toBe(409);
  });

  test("Secure media upload validates magic bytes & blocks SVG/executables/unauth", async () => {
    const unauth = await request(app).post("/api/v1/admin/media/upload").attach("file", VALID_PNG, "test.png");
    expect(unauth.status).toBe(401);

    const svgReject = await ownerAgent.post("/api/v1/admin/media/upload").set("X-CSRF-Token", ownerCsrf).attach("file", Buffer.from("<svg></svg>"), "evil.svg");
    expect(svgReject.status).toBe(400);

    const fakePng = await ownerAgent.post("/api/v1/admin/media/upload").set("X-CSRF-Token", ownerCsrf).attach("file", Buffer.from("not a real png!!"), "fake.png");
    expect(fakePng.status).toBe(400);

    const ok = await ownerAgent.post("/api/v1/admin/media/upload").set("X-CSRF-Token", ownerCsrf).field("altText", "QA Test Image").attach("file", VALID_PNG, "valid.png");
    expect(ok.status).toBe(201);
    testMediaId = ok.body.data.asset.id;
    cleanup.mediaIds.push(testMediaId);

    const served = await request(app).get(`/api/v1/media/${testMediaId}/file`);
    expect(served.status).toBe(200);
    expect(served.headers["x-content-type-options"]).toBe("nosniff");
  });

  test("Product lifecycle: draft -> variant -> media -> publish -> public masking -> price history -> slug redirect -> archive", async () => {
    const created = await ownerAgent
      .post("/api/v1/admin/products")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        sku: `SKU-${TAG}`,
        barcode: `BC-${TAG}`,
        title: `=FormulaPhone ${TAG}`, // Also tests CWE-1236 on export!
        slug: `${TAG}-phone`,
        categoryId: testCatId,
        subcategoryId: testChildCatId,
        brandId: testBrandId,
        inspectionNotes: "SECRET_INTERNAL_INSPECTION",
        sellingPricePaise: 2000000,
        mrpPaise: 2500000,
        purchaseCostPaise: 1500000,
        specifications: [{ specGroup: "Hardware", specKey: "RAM", specValue: "8GB" }],
      });
    expect(created.status).toBe(201);
    testProdId = created.body.data.product.id;
    cleanup.prodIds.push(testProdId);

    // Duplicate SKU blocked
    const dupSku = await ownerAgent.post("/api/v1/admin/products").set("X-CSRF-Token", ownerCsrf).send({ sku: `SKU-${TAG}`, title: "Dup", slug: `${TAG}-dup`, categoryId: testCatId });
    expect(dupSku.status).toBe(409);

    // Draft MUST NOT appear publicly
    expect((await request(app).get(`/api/v1/products/${TAG}-phone`)).status).toBe(404);

    // Add variant + block duplicate combo
    const v1 = await ownerAgent.post(`/api/v1/admin/products/${testProdId}/variants`).set("X-CSRF-Token", ownerCsrf).send({ sku: `VAR-${TAG}-1`, attributes: { RAM: "8GB", Colour: "Black" }, sellingPricePaise: 2000000 });
    expect(v1.status).toBe(201);
    const vDup = await ownerAgent.post(`/api/v1/admin/products/${testProdId}/variants`).set("X-CSRF-Token", ownerCsrf).send({ sku: `VAR-${TAG}-2`, attributes: { Colour: "black", ram: "8gb" } });
    expect(vDup.status).toBe(409);

    // Attach media & confirm referenced media cannot be archived
    await ownerAgent.post(`/api/v1/admin/products/${testProdId}/media`).set("X-CSRF-Token", ownerCsrf).send({ mediaId: testMediaId, isPrimary: true });
    expect((await ownerAgent.post(`/api/v1/admin/media/${testMediaId}/archive`).set("X-CSRF-Token", ownerCsrf)).status).toBe(409);

    // Category with active/draft product cannot be archived
    expect((await ownerAgent.post(`/api/v1/admin/categories/${testCatId}/archive`).set("X-CSRF-Token", ownerCsrf)).status).toBe(409);

    // Publish product & confirm public API masking
    expect((await ownerAgent.post(`/api/v1/admin/products/${testProdId}/publish`).set("X-CSRF-Token", ownerCsrf)).status).toBe(200);
    const pubRes = await request(app).get(`/api/v1/products/${TAG.replace(/_/g, "-")}-phone`);
    expect(pubRes.status).toBe(200);
    const pubJson = JSON.stringify(pubRes.body);
    expect(pubJson).not.toContain("purchaseCostPaise");
    expect(pubJson).not.toContain("SECRET_INTERNAL_INSPECTION");
    expect(pubRes.body.data.product.availabilityStatus).toBe("unknown");

    // Sales role blocked from modifying pricing; owner updates price & records history
    expect((await salesAgent.put(`/api/v1/admin/products/${testProdId}/pricing`).set("X-CSRF-Token", salesCsrf).send({ sellingPricePaise: 1900000 })).status).toBe(403);
    const prUp = await ownerAgent.put(`/api/v1/admin/products/${testProdId}/pricing`).set("X-CSRF-Token", ownerCsrf).send({ sellingPricePaise: 1900000, mrpPaise: 2500000, reason: "QA test" });
    expect(prUp.status).toBe(200);
    const hist = await ownerAgent.get(`/api/v1/admin/products/${testProdId}/price-history`);
    expect(hist.body.data.history.length).toBeGreaterThanOrEqual(2);

    // Slug change records redirect history
    const newSlug = `${TAG.replace(/_/g, "-")}-phone-v2`;
    await ownerAgent.patch(`/api/v1/admin/products/${testProdId}`).set("X-CSRF-Token", ownerCsrf).send({ slug: newSlug });
    const redir = await request(app).get(`/api/v1/products/${TAG.replace(/_/g, "-")}-phone`);
    expect(redir.status).toBe(200);
    expect(redir.body.data.redirectToSlug).toBe(newSlug);

    // Export CWE-1236 formula neutralization check
    const expOwner = await ownerAgent.get("/api/v1/admin/products/export?format=csv");
    expect(expOwner.status).toBe(200);
    expect(expOwner.text).toContain("purchase_cost_rupees");
    expect(expOwner.text).toContain(`'=FormulaPhone ${TAG}`);

    // Archive removes from public listing & shows archived 404
    expect((await ownerAgent.post(`/api/v1/admin/products/${testProdId}/archive`).set("X-CSRF-Token", ownerCsrf)).status).toBe(200);
    expect((await request(app).get(`/api/v1/products/${newSlug}`)).status).toBe(404);
  });

  test("Transactional CSV bulk import aborts cleanly on error & commits valid rows", async () => {
    const badCsv = `sku,title,slug,category_slug,selling_price_rupees\nIMP-OK-${TAG},Valid Item,imp-ok-${TAG},${TAG}-root,1000\nIMP-BAD-${TAG},Bad Item,imp-bad-${TAG},no-such-cat,-5\n`;
    const abortRes = await ownerAgent.post("/api/v1/admin/products/import").set("X-CSRF-Token", ownerCsrf).field("mode", "commit").attach("file", Buffer.from(badCsv), "bad.csv");
    expect(abortRes.status).toBe(422);
    expect(await Product.findOne({ where: { sku: `IMP-OK-${TAG}` } })).toBeNull();

    const goodCsv = `sku,title,slug,category_slug,selling_price_rupees,mrp_rupees\nIMP-GOOD-${TAG},Imported Item,imp-good-${TAG},${testCatSlug},1200,1500\n`;
    const okRes = await ownerAgent.post("/api/v1/admin/products/import").set("X-CSRF-Token", ownerCsrf).field("mode", "commit").attach("file", Buffer.from(goodCsv), "good.csv");
    expect(okRes.status).toBe(201);
    const created = await Product.findOne({ where: { sku: `IMP-GOOD-${TAG}` } });
    expect(created).not.toBeNull();
    cleanup.prodIds.push(created.id);
  });

  test("CMS pages/revisions, scheduled banners, internal ads & offers work cleanly", async () => {
    const p1 = await ownerAgent.post("/api/v1/admin/cms/pages").set("X-CSRF-Token", ownerCsrf).send({ slug: `${TAG}-about`, title: "About v1", contentJson: { body: "v1" }, status: "published" });
    expect(p1.status).toBe(200);
    cleanup.pageIds.push(p1.body.data.page.id);
    await ownerAgent.post("/api/v1/admin/cms/pages").set("X-CSRF-Token", ownerCsrf).send({ slug: `${TAG}-about`, title: "About v2", contentJson: { body: "v2" } });
    const revs = await ownerAgent.get(`/api/v1/admin/cms/revisions/cms_page/${p1.body.data.page.id}`);
    expect(revs.body.data.revisions.length).toBe(2);
    const v1Rev = revs.body.data.revisions.find((r) => r.versionNum === 1);
    const rest = await ownerAgent.post(`/api/v1/admin/cms/revisions/${v1Rev.id}/restore`).set("X-CSRF-Token", ownerCsrf);
    expect(rest.body.data.page.title).toBe("About v1");

    const bn = await ownerAgent.post("/api/v1/admin/banners").set("X-CSRF-Token", ownerCsrf).send({ title: `Banner ${TAG}`, placement: "home_hero", status: "published", ctaUrl: "/shop" });
    expect(bn.status).toBe(201);
    cleanup.bannerIds.push(bn.body.data.banner.id);

    // Block intrusive checkout ad
    expect((await ownerAgent.post("/api/v1/admin/advertisements").set("X-CSRF-Token", ownerCsrf).send({ campaignName: "Bad", placement: "checkout_sidebar" })).status).toBe(400);
    const ad = await ownerAgent.post("/api/v1/admin/advertisements").set("X-CSRF-Token", ownerCsrf).send({ campaignName: `Ad ${TAG}`, placement: "home_promo", status: "published" });
    expect(ad.status).toBe(201);
    cleanup.adIds.push(ad.body.data.advertisement.id);

    const cmsHome = await request(app).get("/api/v1/cms/home");
    expect(cmsHome.status).toBe(200);
    expect(cmsHome.body.data.banners.some((b) => b.id === bn.body.data.banner.id)).toBe(true);

    // Offer validation & creation
    expect((await ownerAgent.post("/api/v1/admin/offers").set("X-CSRF-Token", ownerCsrf).send({ title: "Too high", discountType: "percentage", valueInt: 150 })).status).toBe(400);
    const off = await ownerAgent.post("/api/v1/admin/offers").set("X-CSRF-Token", ownerCsrf).send({ title: `Draft Offer ${TAG}`, code: `QA${TAG}`.slice(0, 20), discountType: "percentage", valueInt: 10, status: "draft" });
    expect(off.status).toBe(201);
    cleanup.offerIds.push(off.body.data.offer.id);
  });
});
