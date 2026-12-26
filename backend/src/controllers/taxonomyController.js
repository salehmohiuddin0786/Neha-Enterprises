const { Op } = require("sequelize");
const { withTransaction } = require("../config/database");
const { Category, Brand, Product, ProductAttribute } = require("../models/catalogue");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { slugify, isSafeUrl } = require("../services/pricingCalcService");
const { recordAudit } = require("../services/auditService");

// Detect circular parent chain inside categories
async function createsCategoryCycle(categoryId, newParentId) {
  if (!newParentId) return false;
  if (categoryId && categoryId === newParentId) return true;
  const visited = new Set([categoryId].filter(Boolean));
  let cur = newParentId;
  let guard = 0;
  while (cur && guard < 25) {
    if (visited.has(cur)) return true;
    visited.add(cur);
    const parent = await Category.findByPk(cur, { attributes: ["id", "parentId"] });
    cur = parent?.parentId || null;
    guard += 1;
  }
  return false;
}

// ---- CATEGORIES ----
async function listCategories(req, res, next) {
  try {
    const includeArchived = req.query.includeArchived === "true";
    const where = includeArchived ? {} : { status: { [Op.ne]: "archived" } };
    const rows = await Category.findAll({
      where,
      order: [["displayOrder", "ASC"], ["name", "ASC"]],
    });
    return sendOk(res, { categories: rows });
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return next(Errors.validation("Category name is required."));
    const slug = slugify(req.body.slug || name);
    if (!slug) return next(Errors.validation("Valid slug is required."));

    const dup = await Category.findOne({ where: { slug } });
    if (dup) return next(Errors.conflict(`Category slug already exists: ${slug}`));

    const parentId = req.body.parentId || null;
    if (parentId) {
      const parent = await Category.findByPk(parentId);
      if (!parent || parent.status === "archived") {
        return next(Errors.validation("Invalid or archived parent category."));
      }
    }

    const row = await withTransaction(async (transaction) => {
      const created = await Category.create(
        {
          id: newId(),
          parentId,
          name,
          slug,
          description: req.body.description || null,
          icon: req.body.icon || null,
          imageMediaId: req.body.imageMediaId || null,
          displayOrder: Number(req.body.displayOrder) || 0,
          isFeatured: Boolean(req.body.isFeatured),
          isVisibleNav: req.body.isVisibleNav !== false,
          status: req.body.status === "inactive" ? "inactive" : "active",
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "category.created",
          entityType: "category",
          entityId: created.id,
          requestId: res.locals.requestId,
          after: { name, slug, parentId },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return created;
    });
    return sendOk(res, { category: row }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const row = await Category.findByPk(req.params.id);
    if (!row) return next(Errors.notFound("Category not found."));

    const nextSlug = req.body.slug !== undefined ? slugify(req.body.slug) : row.slug;
    if (nextSlug !== row.slug) {
      const dup = await Category.findOne({ where: { slug: nextSlug, id: { [Op.ne]: row.id } } });
      if (dup) return next(Errors.conflict(`Category slug already exists: ${nextSlug}`));
    }

    const nextParentId = req.body.parentId !== undefined ? (req.body.parentId || null) : row.parentId;
    if (nextParentId) {
      const parent = await Category.findByPk(nextParentId);
      if (!parent || parent.status === "archived") return next(Errors.validation("Invalid parent category."));
      if (await createsCategoryCycle(row.id, nextParentId)) {
        return next(Errors.validation("Circular category relationship is not allowed."));
      }
    }

    const before = { name: row.name, slug: row.slug, parentId: row.parentId, status: row.status };
    await withTransaction(async (transaction) => {
      await row.update(
        {
          name: req.body.name !== undefined ? String(req.body.name).trim() : row.name,
          slug: nextSlug,
          parentId: nextParentId,
          description: req.body.description !== undefined ? req.body.description : row.description,
          icon: req.body.icon !== undefined ? req.body.icon : row.icon,
          imageMediaId: req.body.imageMediaId !== undefined ? req.body.imageMediaId : row.imageMediaId,
          displayOrder: req.body.displayOrder !== undefined ? Number(req.body.displayOrder) || 0 : row.displayOrder,
          isFeatured: req.body.isFeatured !== undefined ? Boolean(req.body.isFeatured) : row.isFeatured,
          isVisibleNav: req.body.isVisibleNav !== undefined ? Boolean(req.body.isVisibleNav) : row.isVisibleNav,
          status: req.body.status !== undefined ? req.body.status : row.status,
          archivedAt: req.body.status === "active" ? null : row.archivedAt,
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "category.updated",
          entityType: "category",
          entityId: row.id,
          requestId: res.locals.requestId,
          before,
          after: { name: row.name, slug: row.slug, parentId: row.parentId, status: row.status },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { category: row });
  } catch (err) {
    return next(err);
  }
}

async function archiveCategory(req, res, next) {
  try {
    const row = await Category.findByPk(req.params.id);
    if (!row) return next(Errors.notFound("Category not found."));

    const activeProducts = await Product.count({
      where: {
        status: { [Op.in]: ["active", "draft"] },
        [Op.or]: [{ categoryId: row.id }, { subcategoryId: row.id }],
      },
    });
    if (activeProducts > 0) {
      return next(Errors.conflict(`Cannot archive category with ${activeProducts} active/draft product(s). Reassign or archive them first.`));
    }

    await withTransaction(async (transaction) => {
      await row.update({ status: "archived", archivedAt: new Date() }, { transaction });
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "category.archived",
          entityType: "category",
          entityId: row.id,
          requestId: res.locals.requestId,
          before: { status: "active" },
          after: { status: "archived" },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { archived: true, id: row.id });
  } catch (err) {
    return next(err);
  }
}

// ---- BRANDS ----
async function listBrands(req, res, next) {
  try {
    const q = String(req.query.q || "").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (q) where.name = { [Op.like]: `%${q}%` };

    const { count, rows } = await Brand.findAndCountAll({
      where,
      order: [["displayOrder", "ASC"], ["name", "ASC"]],
      limit,
      offset: (page - 1) * limit,
    });
    return sendOk(res, { brands: rows }, { meta: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)) } });
  } catch (err) {
    return next(err);
  }
}

async function createBrand(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return next(Errors.validation("Brand name is required."));
    const slug = slugify(req.body.slug || name);
    if (req.body.websiteUrl && !isSafeUrl(req.body.websiteUrl)) {
      return next(Errors.validation("Invalid brand website URL."));
    }
    const dup = await Brand.findOne({ where: { [Op.or]: [{ name }, { slug }] } });
    if (dup) return next(Errors.conflict("Brand name or slug already exists."));

    const created = await withTransaction(async (transaction) => {
      const b = await Brand.create(
        {
          id: newId(),
          name,
          slug,
          logoMediaId: req.body.logoMediaId || null,
          description: req.body.description || null,
          websiteUrl: req.body.websiteUrl || null,
          isFeatured: Boolean(req.body.isFeatured),
          displayOrder: Number(req.body.displayOrder) || 0,
          status: req.body.status === "inactive" ? "inactive" : "active",
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "brand.created",
          entityType: "brand",
          entityId: b.id,
          requestId: res.locals.requestId,
          after: { name, slug },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return b;
    });
    return sendOk(res, { brand: created }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function updateBrand(req, res, next) {
  try {
    const row = await Brand.findByPk(req.params.id);
    if (!row) return next(Errors.notFound("Brand not found."));
    if (req.body.websiteUrl && !isSafeUrl(req.body.websiteUrl)) {
      return next(Errors.validation("Invalid brand website URL."));
    }
    const nextSlug = req.body.slug !== undefined ? slugify(req.body.slug) : row.slug;
    if (nextSlug !== row.slug) {
      const dup = await Brand.findOne({ where: { slug: nextSlug, id: { [Op.ne]: row.id } } });
      if (dup) return next(Errors.conflict("Brand slug already exists."));
    }
    await withTransaction(async (transaction) => {
      await row.update(
        {
          name: req.body.name !== undefined ? String(req.body.name).trim() : row.name,
          slug: nextSlug,
          logoMediaId: req.body.logoMediaId !== undefined ? req.body.logoMediaId : row.logoMediaId,
          description: req.body.description !== undefined ? req.body.description : row.description,
          websiteUrl: req.body.websiteUrl !== undefined ? req.body.websiteUrl : row.websiteUrl,
          isFeatured: req.body.isFeatured !== undefined ? Boolean(req.body.isFeatured) : row.isFeatured,
          displayOrder: req.body.displayOrder !== undefined ? Number(req.body.displayOrder) || 0 : row.displayOrder,
          status: req.body.status !== undefined ? req.body.status : row.status,
          archivedAt: req.body.status === "archived" ? new Date() : (req.body.status === "active" ? null : row.archivedAt),
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "brand.updated",
          entityType: "brand",
          entityId: row.id,
          requestId: res.locals.requestId,
          after: { name: row.name, slug: row.slug, status: row.status },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { brand: row });
  } catch (err) {
    return next(err);
  }
}

// ---- ATTRIBUTES ----
async function listAttributes(_req, res, next) {
  try {
    const rows = await ProductAttribute.findAll({
      where: { status: "active" },
      order: [["name", "ASC"]],
    });
    return sendOk(res, { attributes: rows });
  } catch (err) {
    return next(err);
  }
}

async function createAttribute(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return next(Errors.validation("Attribute name is required."));
    const slug = slugify(req.body.slug || name);
    const dup = await ProductAttribute.findOne({ where: { [Op.or]: [{ name }, { slug }] } });
    if (dup) return next(Errors.conflict("Attribute already exists."));
    const created = await ProductAttribute.create({
      id: newId(),
      name,
      slug,
      dataType: ["text", "number", "boolean", "select"].includes(req.body.dataType) ? req.body.dataType : "text",
      unit: req.body.unit || null,
      isFilterable: req.body.isFilterable !== false,
      isVariantAxis: Boolean(req.body.isVariantAxis),
      status: "active",
    });
    return sendOk(res, { attribute: created }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  archiveCategory,
  listBrands,
  createBrand,
  updateBrand,
  listAttributes,
  createAttribute,
};
