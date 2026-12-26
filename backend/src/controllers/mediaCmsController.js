const { Op } = require("sequelize");
const { withTransaction } = require("../config/database");
const {
  MediaAsset,
  ProductMedia,
  VariantMedia,
  Category,
  Brand,
  CmsPage,
  CmsSection,
  CmsRevision,
  CmsNavigationItem,
  CmsBanner,
  Advertisement,
  OfferCoupon,
} = require("../models/catalogue");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { isSafeUrl } = require("../services/pricingCalcService");
const { saveValidatedImageBuffer, resolveSafeFilePath } = require("../services/mediaStorageService");
const { recordAudit } = require("../services/auditService");

// ---- MEDIA LIBRARY ----
async function uploadMedia(req, res, next) {
  try {
    if (!req.file) return next(Errors.validation("No image file uploaded."));
    const meta = saveValidatedImageBuffer({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      size: req.file.size,
    });
    const asset = await withTransaction(async (transaction) => {
      const row = await MediaAsset.create(
        {
          id: newId(),
          ...meta,
          altText: String(req.body.altText || "").trim() || null,
          mediaType: ["product", "category", "brand", "cms", "ad", "other"].includes(req.body.mediaType)
            ? req.body.mediaType
            : "product",
          uploadedBy: req.auth.user.id,
          status: "active",
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "media.uploaded",
          entityType: "media_asset",
          entityId: row.id,
          requestId: res.locals.requestId,
          after: { storageKey: row.storageKey, mimeType: row.mimeType, sizeBytes: row.sizeBytes },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return row;
    });
    return sendOk(res, { asset: { ...asset.toJSON(), url: `/api/v1/media/${asset.id}/file` } }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function listMedia(req, res, next) {
  try {
    const q = String(req.query.q || "").trim();
    const where = { status: req.query.includeArchived === "true" ? { [Op.ne]: null } : "active" };
    if (req.query.mediaType) where.mediaType = req.query.mediaType;
    if (q) where.originalName = { [Op.like]: `%${q}%` };
    const rows = await MediaAsset.findAll({ where, order: [["createdAt", "DESC"]], limit: 100 });
    return sendOk(res, { assets: rows.map((r) => ({ ...r.toJSON(), url: `/api/v1/media/${r.id}/file` })) });
  } catch (err) {
    return next(err);
  }
}

async function serveMediaFile(req, res, next) {
  try {
    const asset = await MediaAsset.findByPk(req.params.id);
    if (!asset || asset.status !== "active") return next(Errors.notFound("Media asset not found."));
    const fullPath = resolveSafeFilePath(asset.storageKey);
    if (!fullPath) return next(Errors.notFound("Stored file unavailable."));
    res.setHeader("Content-Type", asset.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.sendFile(fullPath);
  } catch (err) {
    return next(err);
  }
}

async function archiveMedia(req, res, next) {
  try {
    const asset = await MediaAsset.findByPk(req.params.id);
    if (!asset) return next(Errors.notFound("Media asset not found."));

    const [pm, vm, cat, br, bn, ad] = await Promise.all([
      ProductMedia.count({ where: { mediaId: asset.id, status: "active" } }),
      VariantMedia.count({ where: { mediaId: asset.id, status: "active" } }),
      Category.count({ where: { imageMediaId: asset.id, status: "active" } }),
      Brand.count({ where: { logoMediaId: asset.id, status: "active" } }),
      CmsBanner.count({ where: { status: { [Op.ne]: "archived" }, [Op.or]: [{ desktopMediaId: asset.id }, { tabletMediaId: asset.id }, { mobileMediaId: asset.id }] } }),
      Advertisement.count({ where: { mediaId: asset.id, status: { [Op.ne]: "archived" } } }),
    ]);
    const refTotal = pm + vm + cat + br + bn + ad;
    if (refTotal > 0) {
      return next(Errors.conflict(`Media asset is actively referenced (${refTotal} link(s)) and cannot be archived.`));
    }

    await asset.update({ status: "archived", archivedAt: new Date() });
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "media.archived",
      entityType: "media_asset",
      entityId: asset.id,
      requestId: res.locals.requestId,
      ipAddress: req.ip,
    });
    return sendOk(res, { archived: true });
  } catch (err) {
    return next(err);
  }
}

// ---- CMS PAGES, SECTIONS & REVISIONS ----
async function listCmsPages(_req, res, next) {
  try {
    const pages = await CmsPage.findAll({
      include: [{ model: CmsSection, as: "sections", required: false }],
      order: [["slug", "ASC"]],
    });
    return sendOk(res, { pages });
  } catch (err) {
    return next(err);
  }
}

async function saveCmsPage(req, res, next) {
  try {
    const b = req.body;
    const slug = String(b.slug || "").trim().toLowerCase();
    if (!slug || !b.title) return next(Errors.validation("slug and title are required."));
    const page = await withTransaction(async (transaction) => {
      let row = await CmsPage.findOne({ where: { slug }, transaction });
      if (row) {
        await row.update(
          {
            title: b.title,
            contentJson: b.contentJson ?? row.contentJson,
            seoTitle: b.seoTitle ?? row.seoTitle,
            seoDescription: b.seoDescription ?? row.seoDescription,
            isApproved: b.isApproved ?? row.isApproved,
            status: b.status || row.status,
            scheduledAt: b.scheduledAt ? new Date(b.scheduledAt) : row.scheduledAt,
            publishedAt: b.status === "published" ? new Date() : row.publishedAt,
            updatedBy: req.auth.user.id,
          },
          { transaction }
        );
      } else {
        row = await CmsPage.create(
          {
            id: newId(),
            slug,
            title: b.title,
            pageType: b.pageType || "info",
            contentJson: b.contentJson || {},
            seoTitle: b.seoTitle || null,
            seoDescription: b.seoDescription || null,
            isApproved: Boolean(b.isApproved),
            status: "draft",
            updatedBy: req.auth.user.id,
          },
          { transaction }
        );
      }

      const prevCount = await CmsRevision.count({ where: { entityType: "cms_page", entityId: row.id }, transaction });
      await CmsRevision.create(
        {
          id: newId(),
          entityType: "cms_page",
          entityId: row.id,
          versionNum: prevCount + 1,
          snapshotJson: row.toJSON(),
          createdBy: req.auth.user.id,
          note: b.note || "Saved via CMS",
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "cms.page_saved",
          entityType: "cms_page",
          entityId: row.id,
          requestId: res.locals.requestId,
          after: { slug: row.slug, status: row.status },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return row;
    });
    return sendOk(res, { page });
  } catch (err) {
    return next(err);
  }
}

async function listCmsRevisions(req, res, next) {
  try {
    const revs = await CmsRevision.findAll({
      where: { entityType: req.params.entityType, entityId: req.params.entityId },
      order: [["versionNum", "DESC"]],
    });
    return sendOk(res, { revisions: revs });
  } catch (err) {
    return next(err);
  }
}

async function restoreCmsRevision(req, res, next) {
  try {
    const rev = await CmsRevision.findByPk(req.params.revisionId);
    if (!rev || rev.entityType !== "cms_page") return next(Errors.notFound("Revision not found."));
    const page = await CmsPage.findByPk(rev.entityId);
    if (!page) return next(Errors.notFound("Target page not found."));
    const snap = rev.snapshotJson || {};
    await page.update({
      title: snap.title || page.title,
      contentJson: snap.contentJson || {},
      seoTitle: snap.seoTitle ?? page.seoTitle,
      seoDescription: snap.seoDescription ?? page.seoDescription,
      status: "draft", // Restored as draft for safe preview before re-publish
      updatedBy: req.auth.user.id,
    });
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "cms.revision_restored",
      entityType: "cms_page",
      entityId: page.id,
      requestId: res.locals.requestId,
      after: { versionRestored: rev.versionNum },
      ipAddress: req.ip,
    });
    return sendOk(res, { page, restoredVersion: rev.versionNum });
  } catch (err) {
    return next(err);
  }
}

// ---- BANNERS ----
async function listBanners(_req, res, next) {
  try {
    const rows = await CmsBanner.findAll({
      where: { status: { [Op.ne]: "archived" } },
      include: [
        { model: MediaAsset, as: "desktopMedia", required: false },
        { model: MediaAsset, as: "tabletMedia", required: false },
        { model: MediaAsset, as: "mobileMedia", required: false },
      ],
      order: [["placement", "ASC"], ["displayOrder", "ASC"]],
    });
    return sendOk(res, { banners: rows });
  } catch (err) {
    return next(err);
  }
}

async function createBanner(req, res, next) {
  try {
    const b = req.body;
    if (!b.title) return next(Errors.validation("Banner title is required."));
    if (b.ctaUrl && !isSafeUrl(b.ctaUrl)) return next(Errors.validation("Unsafe CTA destination URL."));
    const row = await CmsBanner.create({
      id: newId(),
      title: b.title,
      description: b.description || null,
      placement: b.placement || "home_hero",
      desktopMediaId: b.desktopMediaId || null,
      tabletMediaId: b.tabletMediaId || null,
      mobileMediaId: b.mobileMediaId || null,
      altText: b.altText || null,
      ctaLabel: b.ctaLabel || null,
      ctaUrl: b.ctaUrl || null,
      displayOrder: Number(b.displayOrder) || 0,
      startAt: b.startAt ? new Date(b.startAt) : null,
      endAt: b.endAt ? new Date(b.endAt) : null,
      status: ["draft", "published", "scheduled", "paused"].includes(b.status) ? b.status : "draft",
    });
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "banner.created",
      entityType: "cms_banner",
      entityId: row.id,
      requestId: res.locals.requestId,
      after: { title: row.title, placement: row.placement, status: row.status },
      ipAddress: req.ip,
    });
    return sendOk(res, { banner: row }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function updateBanner(req, res, next) {
  try {
    const row = await CmsBanner.findByPk(req.params.id);
    if (!row) return next(Errors.notFound("Banner not found."));
    if (req.body.ctaUrl && !isSafeUrl(req.body.ctaUrl)) return next(Errors.validation("Unsafe CTA destination URL."));
    const patch = {};
    for (const f of ["title", "description", "placement", "desktopMediaId", "tabletMediaId", "mobileMediaId", "altText", "ctaLabel", "ctaUrl", "displayOrder", "status"]) {
      if (req.body[f] !== undefined) patch[f] = req.body[f];
    }
    if (req.body.startAt !== undefined) patch.startAt = req.body.startAt ? new Date(req.body.startAt) : null;
    if (req.body.endAt !== undefined) patch.endAt = req.body.endAt ? new Date(req.body.endAt) : null;
    await row.update(patch);
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "banner.updated",
      entityType: "cms_banner",
      entityId: row.id,
      requestId: res.locals.requestId,
      after: patch,
      ipAddress: req.ip,
    });
    return sendOk(res, { banner: row });
  } catch (err) {
    return next(err);
  }
}

// ---- ADVERTISEMENTS ----
async function listAds(_req, res, next) {
  try {
    const rows = await Advertisement.findAll({
      where: { status: { [Op.ne]: "archived" } },
      order: [["priority", "DESC"], ["createdAt", "DESC"]],
    });
    return sendOk(res, { advertisements: rows });
  } catch (err) {
    return next(err);
  }
}

async function createAd(req, res, next) {
  try {
    const b = req.body;
    if (!b.campaignName || !b.placement) return next(Errors.validation("campaignName and placement are required."));
    if (b.placement.toLowerCase().includes("checkout")) {
      return next(Errors.validation("Intrusive checkout advertisements are disabled by policy."));
    }
    if (b.ctaUrl && !isSafeUrl(b.ctaUrl)) return next(Errors.validation("Unsafe CTA destination URL."));
    const row = await Advertisement.create({
      id: newId(),
      campaignName: b.campaignName,
      placement: b.placement,
      heading: b.heading || null,
      description: b.description || null,
      mediaId: b.mediaId || null,
      ctaLabel: b.ctaLabel || null,
      ctaUrl: b.ctaUrl || null,
      priority: Number(b.priority) || 0,
      startAt: b.startAt ? new Date(b.startAt) : null,
      endAt: b.endAt ? new Date(b.endAt) : null,
      status: ["draft", "published", "scheduled", "paused"].includes(b.status) ? b.status : "draft",
    });
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "ad.created",
      entityType: "advertisement",
      entityId: row.id,
      requestId: res.locals.requestId,
      after: { campaignName: row.campaignName, placement: row.placement },
      ipAddress: req.ip,
    });
    return sendOk(res, { advertisement: row }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function updateAd(req, res, next) {
  try {
    const row = await Advertisement.findByPk(req.params.id);
    if (!row) return next(Errors.notFound("Advertisement not found."));
    if (req.body.ctaUrl && !isSafeUrl(req.body.ctaUrl)) return next(Errors.validation("Unsafe CTA destination URL."));
    const patch = {};
    for (const f of ["campaignName", "placement", "heading", "description", "mediaId", "ctaLabel", "ctaUrl", "priority", "status"]) {
      if (req.body[f] !== undefined) patch[f] = req.body[f];
    }
    await row.update(patch);
    return sendOk(res, { advertisement: row });
  } catch (err) {
    return next(err);
  }
}

// ---- OFFERS & COUPONS ----
async function listOffers(_req, res, next) {
  try {
    const rows = await OfferCoupon.findAll({
      where: { status: { [Op.ne]: "archived" } },
      order: [["createdAt", "DESC"]],
    });
    return sendOk(res, { offers: rows });
  } catch (err) {
    return next(err);
  }
}

async function createOffer(req, res, next) {
  try {
    const b = req.body;
    if (!b.title || !["percentage", "fixed", "free_delivery"].includes(b.discountType)) {
      return next(Errors.validation("title and valid discountType are required."));
    }
    if (Number(b.valueInt) < 0) return next(Errors.validation("Discount value cannot be negative."));
    if (b.discountType === "percentage" && Number(b.valueInt) > 100) {
      return next(Errors.validation("Percentage discount cannot exceed 100%."));
    }
    const row = await OfferCoupon.create({
      id: newId(),
      code: b.code ? String(b.code).trim().toUpperCase() : null,
      title: b.title,
      offerType: b.offerType === "offer" ? "offer" : "coupon",
      discountType: b.discountType,
      valueInt: Math.round(Number(b.valueInt) || 0),
      minPurchasePaise: Math.max(0, Math.round(Number(b.minPurchasePaise) || 0)),
      maxDiscountPaise: b.maxDiscountPaise !== undefined && b.maxDiscountPaise !== null ? Math.round(Number(b.maxDiscountPaise)) : null,
      scopeType: ["all", "product", "category", "brand"].includes(b.scopeType) ? b.scopeType : "all",
      scopeIdsJson: b.scopeIds || null,
      minQty: Math.max(1, Number(b.minQty) || 1),
      customerGroup: b.customerGroup || null,
      usageLimit: b.usageLimit || null,
      startAt: b.startAt ? new Date(b.startAt) : null,
      endAt: b.endAt ? new Date(b.endAt) : null,
      status: ["draft", "active", "paused"].includes(b.status) ? b.status : "draft",
    });
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "offer.created",
      entityType: "offer_coupon",
      entityId: row.id,
      requestId: res.locals.requestId,
      after: { code: row.code, title: row.title, status: row.status },
      ipAddress: req.ip,
    });
    return sendOk(res, { offer: row }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

// ---- NAVIGATION ----
async function listNavigation(_req, res, next) {
  try {
    const rows = await CmsNavigationItem.findAll({
      where: { status: "active" },
      order: [["location", "ASC"], ["displayOrder", "ASC"]],
    });
    return sendOk(res, { items: rows });
  } catch (err) {
    return next(err);
  }
}

async function createNavigationItem(req, res, next) {
  try {
    const b = req.body;
    if (!b.label || !b.href || !isSafeUrl(b.href)) {
      return next(Errors.validation("Valid label and safe href are required."));
    }
    const row = await CmsNavigationItem.create({
      id: newId(),
      location: ["header", "mega_menu", "mobile", "footer"].includes(b.location) ? b.location : "header",
      parentId: b.parentId || null,
      label: b.label,
      href: b.href,
      isExternal: Boolean(b.isExternal),
      displayOrder: Number(b.displayOrder) || 0,
      isVisible: b.isVisible !== false,
      isProtected: Boolean(b.isProtected),
      status: "active",
    });
    return sendOk(res, { item: row }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  uploadMedia,
  listMedia,
  serveMediaFile,
  archiveMedia,
  listCmsPages,
  saveCmsPage,
  listCmsRevisions,
  restoreCmsRevision,
  listBanners,
  createBanner,
  updateBanner,
  listAds,
  createAd,
  updateAd,
  listOffers,
  createOffer,
  listNavigation,
  createNavigationItem,
};
