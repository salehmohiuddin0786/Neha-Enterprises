const { Op } = require("sequelize");
const {
  Category,
  Brand,
  Product,
  ProductVariant,
  ProductSpecification,
  ProductPrice,
  ProductMedia,
  MediaAsset,
  ProductSlugHistory,
  CmsPage,
  CmsSection,
  CmsBanner,
  CmsNavigationItem,
  Advertisement,
} = require("../models/catalogue");
const { Errors } = require("../errors/AppError");
const { sendOk } = require("../utils/response");
const { calculatePricingFromPaise } = require("../services/pricingCalcService");

// Explicit PUBLIC ALLOWLIST serializer — NEVER leaks purchaseCostPaise, minApprovedPricePaise, inspectionNotes, or drafts
function serializePublicProduct(prod) {
  const p = typeof prod.toJSON === "function" ? prod.toJSON() : prod;
  const basePrice = (p.prices || []).find((x) => !x.variantId && x.status === "active") || null;
  const priceMetrics = basePrice
    ? calculatePricingFromPaise({
        mrpPaise: basePrice.mrpPaise,
        sellingPricePaise: basePrice.sellingPricePaise,
        promoPricePaise: basePrice.promoPricePaise,
      })
    : null;

  const media = (p.mediaLinks || [])
    .filter((m) => m.status === "active" && m.media && m.media.status === "active")
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
    .map((m) => ({
      id: m.media.id,
      url: `/api/v1/media/${m.media.id}/file`,
      altText: m.media.altText || p.title,
      widthPx: m.media.widthPx,
      heightPx: m.media.heightPx,
      isPrimary: m.isPrimary,
    }));

  return {
    id: p.id,
    sku: p.sku,
    modelNumber: p.modelNumber,
    title: p.title,
    slug: p.slug,
    brand: p.brand ? { id: p.brand.id, name: p.brand.name, slug: p.brand.slug } : null,
    category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
    subcategory: p.subcategory ? { id: p.subcategory.id, name: p.subcategory.name, slug: p.subcategory.slug } : null,
    conditionType: p.conditionType,
    conditionGrade: p.conditionGrade,
    shortDesc: p.shortDesc,
    fullDesc: p.fullDesc,
    warrantyConfig: p.warrantyConfigJson,
    installationRequired: p.installationRequired,
    dimensions: p.dimensionsJson,
    weightGrams: p.weightGrams,
    isFeatured: p.isFeatured,
    isTrending: p.isTrending,
    availabilityStatus: p.availabilityStatus, // honest 'unknown' / 'enquire' unless verified
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    publishedAt: p.publishedAt,
    price: basePrice
      ? {
          sellingPricePaise: Number(basePrice.sellingPricePaise),
          mrpPaise: basePrice.mrpPaise !== null ? Number(basePrice.mrpPaise) : null,
          promoPricePaise: basePrice.promoPricePaise !== null ? Number(basePrice.promoPricePaise) : null,
          taxMode: basePrice.taxMode,
          currency: basePrice.currency,
          discountAmountPaise: priceMetrics.discountAmountPaise,
          discountPercent: priceMetrics.discountPercent,
        }
      : null,
    variants: (p.variants || [])
      .filter((v) => v.status === "active")
      .map((v) => {
        const vp = (p.prices || []).find((x) => x.variantId === v.id && x.status === "active");
        return {
          id: v.id,
          sku: v.sku,
          name: v.name,
          attributes: v.attributesJson,
          conditionType: v.conditionType,
          price: vp
            ? {
                sellingPricePaise: Number(vp.sellingPricePaise),
                mrpPaise: vp.mrpPaise !== null ? Number(vp.mrpPaise) : null,
                promoPricePaise: vp.promoPricePaise !== null ? Number(vp.promoPricePaise) : null,
                currency: vp.currency,
              }
            : null,
        };
      }),
    specifications: (p.specifications || [])
      .filter((s) => s.status === "active")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((s) => ({ group: s.specGroup, key: s.specKey, value: s.specValue })),
    images: media,
  };
}

async function listPublicCategories(_req, res, next) {
  try {
    const rows = await Category.findAll({
      where: { status: "active", isVisibleNav: true },
      order: [["displayOrder", "ASC"], ["name", "ASC"]],
      attributes: ["id", "parentId", "name", "slug", "description", "icon", "displayOrder", "isFeatured"],
    });
    const roots = rows.filter((r) => !r.parentId).map((r) => ({
      ...r.toJSON(),
      subcategories: rows.filter((s) => s.parentId === r.id).map((s) => s.toJSON()),
    }));
    return sendOk(res, { categories: roots });
  } catch (err) {
    return next(err);
  }
}

async function listPublicBrands(_req, res, next) {
  try {
    const rows = await Brand.findAll({
      where: { status: "active" },
      attributes: ["id", "name", "slug", "description", "isFeatured", "displayOrder"],
      order: [["displayOrder", "ASC"], ["name", "ASC"]],
    });
    return sendOk(res, { brands: rows });
  } catch (err) {
    return next(err);
  }
}

async function listPublicProducts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 24));
    const q = String(req.query.q || "").trim();
    const where = { status: "active", isTestFixture: false };

    if (req.query.category) {
      const cat = await Category.findOne({ where: { slug: String(req.query.category), status: "active" } });
      if (!cat) return sendOk(res, { products: [] }, { meta: { page, limit, total: 0, totalPages: 1 } });
      where[Op.or] = [{ categoryId: cat.id }, { subcategoryId: cat.id }];
    }
    if (req.query.brand) {
      const br = await Brand.findOne({ where: { slug: String(req.query.brand), status: "active" } });
      if (!br) return sendOk(res, { products: [] }, { meta: { page, limit, total: 0, totalPages: 1 } });
      where.brandId = br.id;
    }
    if (req.query.condition) where.conditionType = String(req.query.condition);
    if (req.query.featured === "true") where.isFeatured = true;
    if (req.query.trending === "true") where.isTrending = true;
    if (q) {
      where[Op.and] = [
        {
          [Op.or]: [
            { title: { [Op.like]: `%${q}%` } },
            { modelNumber: { [Op.like]: `%${q}%` } },
            { sku: { [Op.like]: `%${q}%` } },
            { searchKeywords: { [Op.like]: `%${q}%` } },
          ],
        },
      ];
    }

    const minPaise = req.query.minPrice !== undefined ? Math.round(Number(req.query.minPrice) * 100) : null;
    const maxPaise = req.query.maxPrice !== undefined ? Math.round(Number(req.query.maxPrice) * 100) : null;
    const priceWhere = { variantId: null, status: "active" };
    if (Number.isFinite(minPaise) && minPaise !== null && minPaise >= 0) priceWhere.sellingPricePaise = { ...(priceWhere.sellingPricePaise || {}), [Op.gte]: minPaise };
    if (Number.isFinite(maxPaise) && maxPaise !== null && maxPaise >= 0) priceWhere.sellingPricePaise = { ...(priceWhere.sellingPricePaise || {}), [Op.lte]: maxPaise };

    let order = [["createdAt", "DESC"]];
    if (req.query.sort === "price_asc") order = [[{ model: ProductPrice, as: "prices" }, "sellingPricePaise", "ASC"]];
    else if (req.query.sort === "price_desc") order = [[{ model: ProductPrice, as: "prices" }, "sellingPricePaise", "DESC"]];
    else if (req.query.sort === "featured") order = [["isFeatured", "DESC"], ["createdAt", "DESC"]];

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [
        { model: Brand, as: "brand", attributes: ["id", "name", "slug"], required: false },
        { model: Category, as: "category", attributes: ["id", "name", "slug"], required: false },
        { model: Category, as: "subcategory", attributes: ["id", "name", "slug"], required: false },
        { model: ProductPrice, as: "prices", where: priceWhere, required: minPaise !== null || maxPaise !== null },
        { model: ProductVariant, as: "variants", where: { status: "active" }, required: false },
        { model: ProductSpecification, as: "specifications", where: { status: "active" }, required: false },
        { model: ProductMedia, as: "mediaLinks", where: { status: "active" }, required: false, include: [{ model: MediaAsset, as: "media", required: false }] },
      ],
      order,
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });

    return sendOk(
      res,
      { products: rows.map(serializePublicProduct) },
      { meta: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)) } }
    );
  } catch (err) {
    return next(err);
  }
}

async function getPublicProductBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase();
    let product = await Product.findOne({
      where: { slug, status: "active", isTestFixture: false },
      include: [
        { model: Brand, as: "brand", attributes: ["id", "name", "slug"], required: false },
        { model: Category, as: "category", attributes: ["id", "name", "slug"], required: false },
        { model: Category, as: "subcategory", attributes: ["id", "name", "slug"], required: false },
        { model: ProductPrice, as: "prices", where: { status: "active" }, required: false },
        { model: ProductVariant, as: "variants", where: { status: "active" }, required: false },
        { model: ProductSpecification, as: "specifications", where: { status: "active" }, required: false },
        { model: ProductMedia, as: "mediaLinks", where: { status: "active" }, required: false, include: [{ model: MediaAsset, as: "media", required: false }] },
      ],
    });

    if (!product) {
      // Check slug redirect history
      const hist = await ProductSlugHistory.findOne({ where: { oldSlug: slug, status: "active" } });
      if (hist) {
        const current = await Product.findOne({ where: { id: hist.productId, status: "active", isTestFixture: false }, attributes: ["slug"] });
        if (current) {
          return sendOk(res, { redirectToSlug: current.slug });
        }
      }
      // Check if archived
      const archived = await Product.findOne({ where: { slug, status: "archived" }, attributes: ["id"] });
      if (archived) return next(Errors.notFound("This product has been archived."));
      return next(Errors.notFound("Product not found."));
    }

    return sendOk(res, { product: serializePublicProduct(product) });
  } catch (err) {
    return next(err);
  }
}

async function searchSuggestions(req, res, next) {
  try {
    const q = String(req.query.q || "").trim();
    if (q.length < 2) return sendOk(res, { products: [], categories: [] });
    const [products, categories] = await Promise.all([
      Product.findAll({
        where: { status: "active", isTestFixture: false, title: { [Op.like]: `%${q}%` } },
        attributes: ["id", "title", "slug", "sku"],
        limit: 6,
      }),
      Category.findAll({
        where: { status: "active", name: { [Op.like]: `%${q}%` } },
        attributes: ["id", "name", "slug", "parentId"],
        limit: 5,
      }),
    ]);
    return sendOk(res, { products, categories });
  } catch (err) {
    return next(err);
  }
}

async function getPublicCmsHome(_req, res, next) {
  try {
    const now = new Date();
    const activeWindow = {
      [Op.and]: [
        { [Op.or]: [{ startAt: null }, { startAt: { [Op.lte]: now } }] },
        { [Op.or]: [{ endAt: null }, { endAt: { [Op.gte]: now } }] },
      ],
    };

    const [page, banners, ads, navItems] = await Promise.all([
      CmsPage.findOne({
        where: { slug: "home", status: "published" },
        include: [{ model: CmsSection, as: "sections", where: { isEnabled: true, status: "published" }, required: false }],
      }),
      CmsBanner.findAll({
        where: { status: "published", ...activeWindow },
        order: [["placement", "ASC"], ["displayOrder", "ASC"]],
      }),
      Advertisement.findAll({
        where: { status: "published", ...activeWindow },
        order: [["priority", "DESC"]],
      }),
      CmsNavigationItem.findAll({
        where: { status: "active", isVisible: true },
        order: [["location", "ASC"], ["displayOrder", "ASC"]],
      }),
    ]);

    return sendOk(res, {
      page,
      banners: banners.map((b) => ({
        ...b.toJSON(),
        desktopUrl: b.desktopMediaId ? `/api/v1/media/${b.desktopMediaId}/file` : null,
        tabletUrl: b.tabletMediaId ? `/api/v1/media/${b.tabletMediaId}/file` : null,
        mobileUrl: b.mobileMediaId ? `/api/v1/media/${b.mobileMediaId}/file` : null,
      })),
      advertisements: ads.map((a) => ({
        ...a.toJSON(),
        mediaUrl: a.mediaId ? `/api/v1/media/${a.mediaId}/file` : null,
      })),
      navigation: navItems,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPublicCategories,
  listPublicBrands,
  listPublicProducts,
  getPublicProductBySlug,
  searchSuggestions,
  getPublicCmsHome,
};
