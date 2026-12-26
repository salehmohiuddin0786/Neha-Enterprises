const { Op } = require("sequelize");
const { withTransaction } = require("../config/database");
const {
  Product,
  ProductVariant,
  ProductSpecification,
  ProductPrice,
  ProductPriceHistory,
  ProductMedia,
  MediaAsset,
  ProductSlugHistory,
  Category,
  Brand,
} = require("../models/catalogue");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const {
  calculatePricingFromPaise,
  buildVariantComboKey,
  slugify,
} = require("../services/pricingCalcService");
const { recordAudit } = require("../services/auditService");

function maskPriceRow(price, canViewCosts) {
  if (!price) return null;
  const p = typeof price.toJSON === "function" ? price.toJSON() : { ...price };
  const metrics = calculatePricingFromPaise({
    purchaseCostPaise: canViewCosts ? p.purchaseCostPaise : null,
    mrpPaise: p.mrpPaise,
    sellingPricePaise: p.sellingPricePaise,
    promoPricePaise: p.promoPricePaise,
    minApprovedPricePaise: canViewCosts ? p.minApprovedPricePaise : null,
  });
  if (!canViewCosts) {
    delete p.purchaseCostPaise;
    delete p.minApprovedPricePaise;
  }
  return {
    ...p,
    metrics: canViewCosts
      ? metrics
      : { discountAmountPaise: metrics.discountAmountPaise, discountPercent: metrics.discountPercent },
  };
}

async function listAdminProducts(req, res, next) {
  try {
    const canViewCosts = req.auth.access.sensitiveFlags.canViewCostAndMargins;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const q = String(req.query.q || "").trim();
    const where = { isTestFixture: false };
    if (req.query.status && req.query.status !== "all") where.status = req.query.status;
    if (req.query.categoryId) where.categoryId = req.query.categoryId;
    if (req.query.brandId) where.brandId = req.query.brandId;
    if (q) {
      where[Op.or] = [
        { title: { [Op.like]: `%${q}%` } },
        { sku: { [Op.like]: `%${q}%` } },
        { modelNumber: { [Op.like]: `%${q}%` } },
      ];
    }

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name", "slug"] },
        { model: Brand, as: "brand", attributes: ["id", "name", "slug"] },
        { model: ProductPrice, as: "prices", where: { variantId: null, status: "active" }, required: false },
        { model: ProductMedia, as: "mediaLinks", where: { status: "active" }, required: false, include: [{ model: MediaAsset, as: "media" }] },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });

    return sendOk(
      res,
      {
        products: rows.map((p) => {
          const json = p.toJSON();
          json.prices = (json.prices || []).map((pr) => maskPriceRow(pr, canViewCosts));
          return json;
        }),
      },
      { meta: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)) } }
    );
  } catch (err) {
    return next(err);
  }
}

async function getAdminProduct(req, res, next) {
  try {
    const canViewCosts = req.auth.access.sensitiveFlags.canViewCostAndMargins;
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Category, as: "category" },
        { model: Category, as: "subcategory" },
        { model: Brand, as: "brand" },
        { model: ProductVariant, as: "variants", where: { status: { [Op.ne]: "archived" } }, required: false },
        { model: ProductSpecification, as: "specifications", where: { status: "active" }, required: false },
        { model: ProductPrice, as: "prices", where: { status: "active" }, required: false },
        { model: ProductPriceHistory, as: "priceHistory", limit: 25, order: [["createdAt", "DESC"]], required: false },
        { model: ProductMedia, as: "mediaLinks", where: { status: "active" }, required: false, include: [{ model: MediaAsset, as: "media" }] },
        { model: ProductSlugHistory, as: "slugHistory", required: false },
      ],
    });
    if (!product) return next(Errors.notFound("Product not found."));
    const json = product.toJSON();
    json.prices = (json.prices || []).map((pr) => maskPriceRow(pr, canViewCosts));
    if (!canViewCosts) {
      json.priceHistory = (json.priceHistory || []).filter((h) => h.priceType !== "purchase_cost");
    }
    return sendOk(res, { product: json });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const b = req.body;
    const title = String(b.title || "").trim();
    const sku = String(b.sku || "").trim();
    const slug = slugify(b.slug || title);
    if (!title || !sku || !slug || !b.categoryId) {
      return next(Errors.validation("title, sku, slug, and categoryId are required."));
    }

    const cat = await Category.findByPk(b.categoryId);
    if (!cat || cat.status === "archived") return next(Errors.validation("Invalid or archived categoryId."));

    const dupWhere = [{ sku }, { slug }];
    if (b.barcode) dupWhere.push({ barcode: b.barcode });
    const dup = await Product.findOne({ where: { [Op.or]: dupWhere } });
    if (dup) return next(Errors.conflict("Duplicate SKU, barcode, or URL slug detected."));

    // Validate optional initial price
    let initPrice = null;
    if (b.sellingPricePaise !== undefined) {
      const calc = calculatePricingFromPaise({
        purchaseCostPaise: b.purchaseCostPaise ?? null,
        mrpPaise: b.mrpPaise ?? null,
        sellingPricePaise: b.sellingPricePaise,
        promoPricePaise: b.promoPricePaise ?? null,
        minApprovedPricePaise: b.minApprovedPricePaise ?? null,
      });
      if (!calc.valid) return next(Errors.validation(calc.errors.join(" ")));
      initPrice = calc;
    }

    const created = await withTransaction(async (transaction) => {
      const prod = await Product.create(
        {
          id: newId(),
          sku,
          barcode: b.barcode || null,
          modelNumber: b.modelNumber || null,
          title,
          slug,
          brandId: b.brandId || null,
          categoryId: b.categoryId,
          subcategoryId: b.subcategoryId || null,
          conditionType: b.conditionType || "Brand New",
          conditionGrade: b.conditionGrade || null,
          batteryHealth: b.batteryHealth || null,
          cosmeticCondition: b.cosmeticCondition || null,
          functionalInspection: b.functionalInspection || null,
          includedAccessories: b.includedAccessories || null,
          originalPackaging: b.originalPackaging ?? null,
          inspectionNotes: b.inspectionNotes || null,
          shortDesc: b.shortDesc || null,
          fullDesc: b.fullDesc || null,
          videoUrl: b.videoUrl || null,
          warrantyConfigJson: b.warrantyConfig || null,
          installationRequired: Boolean(b.installationRequired),
          shippingRestrictionsJson: b.shippingRestrictions || null,
          dimensionsJson: b.dimensions || null,
          weightGrams: b.weightGrams || null,
          searchKeywords: b.searchKeywords || null,
          seoTitle: b.seoTitle || null,
          seoDescription: b.seoDescription || null,
          isFeatured: Boolean(b.isFeatured),
          isTrending: Boolean(b.isTrending),
          availabilityStatus: "unknown", // Never fabricated as in_stock on creation
          isTestFixture: Boolean(b.isTestFixture),
          status: "draft", // Always starts as draft until publish workflow passes
        },
        { transaction }
      );

      if (b.sellingPricePaise !== undefined) {
        const priceId = newId();
        await ProductPrice.create(
          {
            id: priceId,
            productId: prod.id,
            variantId: null,
            purchaseCostPaise: b.purchaseCostPaise ?? null,
            mrpPaise: b.mrpPaise ?? null,
            sellingPricePaise: Math.round(Number(b.sellingPricePaise)),
            promoPricePaise: b.promoPricePaise ?? null,
            wholesalePricePaise: b.wholesalePricePaise ?? null,
            b2bPricePaise: b.b2bPricePaise ?? null,
            minApprovedPricePaise: b.minApprovedPricePaise ?? null,
            taxMode: b.taxMode || "unconfigured",
            currency: "INR",
            status: "active",
          },
          { transaction }
        );
        await ProductPriceHistory.create(
          {
            id: newId(),
            productId: prod.id,
            variantId: null,
            priceType: "selling_price",
            previousPaise: null,
            newPaise: Math.round(Number(b.sellingPricePaise)),
            changedBy: req.auth.user.id,
            reason: "Initial product price",
            approvalStatus: initPrice?.requiresApproval ? "pending_approval" : "approved",
          },
          { transaction }
        );
      }

      if (Array.isArray(b.specifications)) {
        for (let i = 0; i < b.specifications.length; i += 1) {
          const sp = b.specifications[i];
          if (!sp?.specKey || sp?.specValue === undefined) continue;
          await ProductSpecification.create(
            {
              id: newId(),
              productId: prod.id,
              specGroup: sp.specGroup || "General",
              specKey: String(sp.specKey).trim(),
              specValue: String(sp.specValue).trim(),
              sortOrder: i,
              status: "active",
            },
            { transaction }
          );
        }
      }

      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "product.created",
          entityType: "product",
          entityId: prod.id,
          requestId: res.locals.requestId,
          after: { sku, slug, status: "draft" },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return prod;
    });

    return sendOk(res, { product: created }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(Errors.notFound("Product not found."));
    const b = req.body;

    const oldSlug = product.slug;
    const nextSlug = b.slug !== undefined ? slugify(b.slug) : oldSlug;
    if (nextSlug !== oldSlug) {
      const dup = await Product.findOne({ where: { slug: nextSlug, id: { [Op.ne]: product.id } } });
      if (dup) return next(Errors.conflict(`Slug already in use: ${nextSlug}`));
    }

    await withTransaction(async (transaction) => {
      if (nextSlug !== oldSlug && product.publishedAt) {
        const [hist] = await ProductSlugHistory.findOrCreate({
          where: { oldSlug },
          defaults: { id: newId(), productId: product.id, oldSlug, status: "active" },
          transaction,
        });
        if (hist.productId !== product.id) await hist.update({ productId: product.id }, { transaction });
      }

      const patch = { slug: nextSlug };
      const fields = [
        "title", "modelNumber", "brandId", "categoryId", "subcategoryId",
        "conditionType", "conditionGrade", "batteryHealth", "cosmeticCondition",
        "functionalInspection", "includedAccessories", "originalPackaging", "inspectionNotes",
        "shortDesc", "fullDesc", "videoUrl", "installationRequired",
        "weightGrams", "searchKeywords", "seoTitle", "seoDescription",
        "isFeatured", "isTrending", "availabilityStatus",
      ];
      for (const f of fields) {
        if (b[f] !== undefined) patch[f] = b[f];
      }
      if (b.warrantyConfig !== undefined) patch.warrantyConfigJson = b.warrantyConfig;
      if (b.shippingRestrictions !== undefined) patch.shippingRestrictionsJson = b.shippingRestrictions;
      if (b.dimensions !== undefined) patch.dimensionsJson = b.dimensions;

      await product.update(patch, { transaction });

      if (Array.isArray(b.specifications)) {
        await ProductSpecification.update({ status: "archived" }, { where: { productId: product.id, status: "active" }, transaction });
        for (let i = 0; i < b.specifications.length; i += 1) {
          const sp = b.specifications[i];
          if (!sp?.specKey || sp?.specValue === undefined) continue;
          await ProductSpecification.create(
            {
              id: newId(),
              productId: product.id,
              specGroup: sp.specGroup || "General",
              specKey: String(sp.specKey).trim(),
              specValue: String(sp.specValue).trim(),
              sortOrder: i,
              status: "active",
            },
            { transaction }
          );
        }
      }

      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "product.updated",
          entityType: "product",
          entityId: product.id,
          requestId: res.locals.requestId,
          before: { slug: oldSlug },
          after: { slug: nextSlug, changedFields: Object.keys(patch) },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });

    return sendOk(res, { product });
  } catch (err) {
    return next(err);
  }
}

async function publishProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: ProductPrice, as: "prices", where: { variantId: null, status: "active" }, required: false }],
    });
    if (!product) return next(Errors.notFound("Product not found."));

    const errs = [];
    if (!product.title?.trim()) errs.push("Product name is required.");
    if (!product.categoryId) errs.push("Category is required.");
    if (!product.slug?.trim()) errs.push("Slug is required.");
    if (!product.prices || product.prices.length === 0) errs.push("Valid selling price is required before publishing.");
    if (errs.length > 0) return next(Errors.validation("Cannot publish product.", { publish: errs.join(" ") }));

    await withTransaction(async (transaction) => {
      await product.update(
        { status: "active", publishedAt: product.publishedAt || new Date(), archivedAt: null },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "product.published",
          entityType: "product",
          entityId: product.id,
          requestId: res.locals.requestId,
          after: { status: "active", slug: product.slug },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { product, published: true });
  } catch (err) {
    return next(err);
  }
}

async function archiveProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(Errors.notFound("Product not found."));
    await withTransaction(async (transaction) => {
      await product.update({ status: "archived", archivedAt: new Date() }, { transaction });
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "product.archived",
          entityType: "product",
          entityId: product.id,
          requestId: res.locals.requestId,
          before: { status: product.status },
          after: { status: "archived" },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { archived: true, id: product.id });
  } catch (err) {
    return next(err);
  }
}

async function restoreProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(Errors.notFound("Product not found."));
    await product.update({ status: "draft", archivedAt: null });
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "product.restored",
      entityType: "product",
      entityId: product.id,
      requestId: res.locals.requestId,
      after: { status: "draft" },
      ipAddress: req.ip,
    });
    return sendOk(res, { restored: true, status: "draft" });
  } catch (err) {
    return next(err);
  }
}

async function duplicateProduct(req, res, next) {
  try {
    const src = await Product.findByPk(req.params.id);
    if (!src) return next(Errors.notFound("Source product not found."));
    const suffix = Date.now().toString(36).slice(-5);
    const created = await Product.create({
      ...src.toJSON(),
      id: newId(),
      sku: `${src.sku}-COPY-${suffix}`,
      barcode: null,
      slug: `${src.slug}-copy-${suffix}`,
      title: `${src.title} (Copy)`,
      status: "draft",
      publishedAt: null,
      archivedAt: null,
      createdAt: undefined,
      updatedAt: undefined,
    });
    return sendOk(res, { product: created }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

// ---- VARIANTS ----
async function addVariant(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(Errors.notFound("Product not found."));
    const attrs = req.body.attributes || {};
    const comboKey = buildVariantComboKey(attrs);
    if (!comboKey) return next(Errors.validation("Variant attributes are required."));
    const sku = String(req.body.sku || "").trim();
    if (!sku) return next(Errors.validation("Variant SKU is required."));

    const dupCombo = await ProductVariant.findOne({ where: { productId: product.id, comboKey, status: { [Op.ne]: "archived" } } });
    if (dupCombo) return next(Errors.conflict("Duplicate variant attribute combination for this product."));
    const dupSku = await ProductVariant.findOne({ where: { sku } });
    if (dupSku) return next(Errors.conflict("Duplicate variant SKU."));

    const created = await withTransaction(async (transaction) => {
      const v = await ProductVariant.create(
        {
          id: newId(),
          productId: product.id,
          sku,
          barcode: req.body.barcode || null,
          name: req.body.name || Object.values(attrs).join(" / "),
          comboKey,
          attributesJson: attrs,
          conditionType: req.body.conditionType || product.conditionType,
          status: "active",
        },
        { transaction }
      );
      if (req.body.sellingPricePaise !== undefined) {
        const calc = calculatePricingFromPaise({
          purchaseCostPaise: req.body.purchaseCostPaise ?? null,
          mrpPaise: req.body.mrpPaise ?? null,
          sellingPricePaise: req.body.sellingPricePaise,
          promoPricePaise: req.body.promoPricePaise ?? null,
        });
        if (!calc.valid) throw Errors.validation(calc.errors.join(" "));
        await ProductPrice.create(
          {
            id: newId(),
            productId: product.id,
            variantId: v.id,
            purchaseCostPaise: req.body.purchaseCostPaise ?? null,
            mrpPaise: req.body.mrpPaise ?? null,
            sellingPricePaise: Math.round(Number(req.body.sellingPricePaise)),
            promoPricePaise: req.body.promoPricePaise ?? null,
            wholesalePricePaise: req.body.wholesalePricePaise ?? null,
            taxMode: req.body.taxMode || "unconfigured",
            currency: "INR",
            status: "active",
          },
          { transaction }
        );
      }
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "variant.created",
          entityType: "product_variant",
          entityId: v.id,
          requestId: res.locals.requestId,
          after: { productId: product.id, sku, comboKey },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return v;
    });
    return sendOk(res, { variant: created }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

// ---- PRICING & PRICE HISTORY ----
async function updatePricing(req, res, next) {
  try {
    const canViewCosts = req.auth.access.sensitiveFlags.canViewCostAndMargins;
    if (!canViewCosts) {
      return next(Errors.forbidden("Modifying pricing requires cost & margin access."));
    }
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(Errors.notFound("Product not found."));

    const variantId = req.body.variantId || null;
    const calc = calculatePricingFromPaise({
      purchaseCostPaise: req.body.purchaseCostPaise ?? null,
      mrpPaise: req.body.mrpPaise ?? null,
      sellingPricePaise: req.body.sellingPricePaise,
      promoPricePaise: req.body.promoPricePaise ?? null,
      minApprovedPricePaise: req.body.minApprovedPricePaise ?? null,
    });
    if (!calc.valid) return next(Errors.validation(calc.errors.join(" ")));

    const result = await withTransaction(async (transaction) => {
      const existing = await ProductPrice.findOne({
        where: { productId: product.id, variantId, status: "active" },
        transaction,
      });

      const approvalStatus = calc.requiresApproval ? "pending_approval" : "approved";
      const prevSelling = existing ? existing.sellingPricePaise : null;
      const prevCost = existing ? existing.purchaseCostPaise : null;

      let priceRow;
      if (existing) {
        priceRow = await existing.update(
          {
            purchaseCostPaise: req.body.purchaseCostPaise ?? existing.purchaseCostPaise,
            mrpPaise: req.body.mrpPaise !== undefined ? req.body.mrpPaise : existing.mrpPaise,
            sellingPricePaise: Math.round(Number(req.body.sellingPricePaise)),
            promoPricePaise: req.body.promoPricePaise !== undefined ? req.body.promoPricePaise : existing.promoPricePaise,
            wholesalePricePaise: req.body.wholesalePricePaise !== undefined ? req.body.wholesalePricePaise : existing.wholesalePricePaise,
            b2bPricePaise: req.body.b2bPricePaise !== undefined ? req.body.b2bPricePaise : existing.b2bPricePaise,
            minApprovedPricePaise: req.body.minApprovedPricePaise !== undefined ? req.body.minApprovedPricePaise : existing.minApprovedPricePaise,
            taxMode: req.body.taxMode || existing.taxMode,
            effectiveFrom: req.body.effectiveFrom ? new Date(req.body.effectiveFrom) : new Date(),
          },
          { transaction }
        );
      } else {
        priceRow = await ProductPrice.create(
          {
            id: newId(),
            productId: product.id,
            variantId,
            purchaseCostPaise: req.body.purchaseCostPaise ?? null,
            mrpPaise: req.body.mrpPaise ?? null,
            sellingPricePaise: Math.round(Number(req.body.sellingPricePaise)),
            promoPricePaise: req.body.promoPricePaise ?? null,
            wholesalePricePaise: req.body.wholesalePricePaise ?? null,
            b2bPricePaise: req.body.b2bPricePaise ?? null,
            minApprovedPricePaise: req.body.minApprovedPricePaise ?? null,
            taxMode: req.body.taxMode || "unconfigured",
            currency: "INR",
            status: "active",
          },
          { transaction }
        );
      }

      if (prevSelling !== priceRow.sellingPricePaise) {
        await ProductPriceHistory.create(
          {
            id: newId(),
            productId: product.id,
            variantId,
            priceType: "selling_price",
            previousPaise: prevSelling,
            newPaise: priceRow.sellingPricePaise,
            changedBy: req.auth.user.id,
            reason: req.body.reason || "Price update",
            approvalStatus,
          },
          { transaction }
        );
      }
      if (req.body.purchaseCostPaise !== undefined && prevCost !== priceRow.purchaseCostPaise) {
        await ProductPriceHistory.create(
          {
            id: newId(),
            productId: product.id,
            variantId,
            priceType: "purchase_cost",
            previousPaise: prevCost,
            newPaise: priceRow.purchaseCostPaise,
            changedBy: req.auth.user.id,
            reason: req.body.reason || "Cost update",
            approvalStatus: "approved",
          },
          { transaction }
        );
      }

      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "pricing.updated",
          entityType: "product_price",
          entityId: priceRow.id,
          requestId: res.locals.requestId,
          before: { sellingPricePaise: prevSelling },
          after: { sellingPricePaise: priceRow.sellingPricePaise, approvalStatus },
          reason: req.body.reason || null,
          ipAddress: req.ip,
        },
        { transaction }
      );
      return { priceRow, calc };
    });

    return sendOk(res, { price: maskPriceRow(result.priceRow, true), approvalRequired: result.calc.requiresApproval });
  } catch (err) {
    return next(err);
  }
}

async function listPriceHistory(req, res, next) {
  try {
    const canViewCosts = req.auth.access.sensitiveFlags.canViewCostAndMargins;
    const where = { productId: req.params.id };
    if (!canViewCosts) where.priceType = { [Op.ne]: "purchase_cost" };
    const rows = await ProductPriceHistory.findAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: 100,
    });
    return sendOk(res, { history: rows });
  } catch (err) {
    return next(err);
  }
}

async function attachProductMedia(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(Errors.notFound("Product not found."));
    const media = await MediaAsset.findByPk(req.body.mediaId);
    if (!media || media.status !== "active") return next(Errors.validation("Invalid media asset."));
    const [link] = await ProductMedia.findOrCreate({
      where: { productId: product.id, mediaId: media.id },
      defaults: { id: newId(), productId: product.id, mediaId: media.id, isPrimary: Boolean(req.body.isPrimary), sortOrder: Number(req.body.sortOrder) || 0, status: "active" },
    });
    if (req.body.isPrimary) {
      await ProductMedia.update({ isPrimary: false }, { where: { productId: product.id, id: { [Op.ne]: link.id } } });
      await link.update({ isPrimary: true });
    }
    return sendOk(res, { link }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAdminProducts,
  getAdminProduct,
  createProduct,
  updateProduct,
  publishProduct,
  archiveProduct,
  restoreProduct,
  duplicateProduct,
  addVariant,
  updatePricing,
  listPriceHistory,
  attachProductMedia,
};
