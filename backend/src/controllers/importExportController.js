const { Op } = require("sequelize");
const { withTransaction } = require("../config/database");
const {
  Product,
  ProductPrice,
  Category,
  Brand,
  ImportJob,
} = require("../models/catalogue");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { toPaise } = require("../utils/money");
const { slugify } = require("../services/pricingCalcService");
const {
  TEMPLATE_HEADERS,
  generateTemplateXlsxBuffer,
  parseSpreadsheetBuffer,
  buildExportXlsxBuffer,
  toSafeCsv,
} = require("../services/bulkImportExportService");
const { recordAudit } = require("../services/auditService");

const MAX_IMPORT_ROWS = 500;

async function downloadTemplate(req, res, next) {
  try {
    const format = req.query.format === "csv" ? "csv" : "xlsx";
    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="neha-product-template.csv"');
      return res.send(toSafeCsv(TEMPLATE_HEADERS, []));
    }
    const buf = await generateTemplateXlsxBuffer();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="neha-product-template.xlsx"');
    return res.send(Buffer.from(buf));
  } catch (err) {
    return next(err);
  }
}

async function importProducts(req, res, next) {
  try {
    if (!req.file) return next(Errors.validation("Upload a .csv or .xlsx file."));
    const mode = req.body.mode === "commit" ? "commit" : "preview";
    const rows = await parseSpreadsheetBuffer(req.file.buffer, req.file.originalname);
    if (rows.length > MAX_IMPORT_ROWS) {
      return next(Errors.validation(`Import exceeds max allowed rows (${MAX_IMPORT_ROWS}).`));
    }

    const [categories, brands, existingProducts] = await Promise.all([
      Category.findAll({ attributes: ["id", "slug", "parentId"] }),
      Brand.findAll({ attributes: ["id", "slug"] }),
      Product.findAll({ attributes: ["id", "sku", "slug", "barcode"] }),
    ]);
    const catBySlug = Object.fromEntries(categories.map((c) => [c.slug.toLowerCase(), c]));
    const brandBySlug = Object.fromEntries(brands.map((b) => [b.slug.toLowerCase(), b]));
    const seenSkus = new Set(existingProducts.map((p) => p.sku.toLowerCase()));
    const seenSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()));
    const seenBarcodes = new Set(existingProducts.filter((p) => p.barcode).map((p) => p.barcode.toLowerCase()));

    const validRows = [];
    const errors = [];

    rows.forEach((r, idx) => {
      const lineNo = idx + 2;
      const sku = String(r.sku || "").trim();
      const title = String(r.title || "").trim();
      const slug = slugify(r.slug || title);
      const cat = catBySlug[String(r.category_slug || "").trim().toLowerCase()];
      const priceNum = Number(r.selling_price_rupees);
      const mrpNum = r.mrp_rupees ? Number(r.mrp_rupees) : null;
      const costNum = r.purchase_cost_rupees ? Number(r.purchase_cost_rupees) : null;
      const barcode = r.barcode ? String(r.barcode).trim() : null;

      if (!sku || !title || !slug || !cat) {
        errors.push({ lineNo, reason: "Missing required sku, title, slug, or valid category_slug." });
        return;
      }
      if (!Number.isFinite(priceNum) || priceNum < 0) {
        errors.push({ lineNo, reason: "Invalid selling_price_rupees." });
        return;
      }
      if (mrpNum !== null && (!Number.isFinite(mrpNum) || mrpNum < priceNum)) {
        errors.push({ lineNo, reason: "MRP must be >= selling price." });
        return;
      }
      if (seenSkus.has(sku.toLowerCase())) {
        errors.push({ lineNo, reason: `Duplicate SKU: ${sku}` });
        return;
      }
      if (seenSlugs.has(slug.toLowerCase())) {
        errors.push({ lineNo, reason: `Duplicate slug: ${slug}` });
        return;
      }
      if (barcode && seenBarcodes.has(barcode.toLowerCase())) {
        errors.push({ lineNo, reason: `Duplicate barcode: ${barcode}` });
        return;
      }
      seenSkus.add(sku.toLowerCase());
      seenSlugs.add(slug.toLowerCase());
      if (barcode) seenBarcodes.add(barcode.toLowerCase());

      validRows.push({
        sku,
        barcode,
        title,
        slug,
        categoryId: cat.id,
        subcategoryId: r.subcategory_slug ? catBySlug[String(r.subcategory_slug).toLowerCase()]?.id || null : null,
        brandId: r.brand_slug ? brandBySlug[String(r.brand_slug).toLowerCase()]?.id || null : null,
        conditionType: ["Brand New", "Open Box", "Refurbished", "Used", "Display Unit"].includes(r.condition_type)
          ? r.condition_type
          : "Brand New",
        sellingPricePaise: toPaise(priceNum),
        mrpPaise: mrpNum !== null ? toPaise(mrpNum) : null,
        purchaseCostPaise: costNum !== null && req.auth.access.sensitiveFlags.canViewCostAndMargins ? toPaise(costNum) : null,
        shortDesc: r.short_desc || null,
      });
    });

    if (mode === "preview") {
      await ImportJob.create({
        id: newId(),
        filename: String(req.file.originalname || "import").slice(0, 191),
        entityType: "products",
        mode: "preview",
        totalRows: rows.length,
        validRows: validRows.length,
        errorRows: errors.length,
        errorsJson: errors,
        createdBy: req.auth.user.id,
        status: "previewed",
      });
      return sendOk(res, { mode: "preview", totalRows: rows.length, validCount: validRows.length, errorCount: errors.length, errors });
    }

    // Transactional ALL-OR-NOTHING commit: invalid rows abort cleanly with ZERO partial inserts
    if (errors.length > 0) {
      await ImportJob.create({
        id: newId(),
        filename: String(req.file.originalname || "import").slice(0, 191),
        entityType: "products",
        mode: "commit",
        totalRows: rows.length,
        validRows: validRows.length,
        errorRows: errors.length,
        errorsJson: errors,
        createdBy: req.auth.user.id,
        status: "failed",
      });
      return next(Errors.unprocessable(`Import aborted cleanly (0 rows committed): ${errors.length} validation error(s).`));
    }

    await withTransaction(async (transaction) => {
      for (const vr of validRows) {
        const prodId = newId();
        await Product.create(
          {
            id: prodId,
            sku: vr.sku,
            barcode: vr.barcode,
            title: vr.title,
            slug: vr.slug,
            categoryId: vr.categoryId,
            subcategoryId: vr.subcategoryId,
            brandId: vr.brandId,
            conditionType: vr.conditionType,
            shortDesc: vr.shortDesc,
            availabilityStatus: "unknown",
            status: "draft",
          },
          { transaction }
        );
        await ProductPrice.create(
          {
            id: newId(),
            productId: prodId,
            variantId: null,
            purchaseCostPaise: vr.purchaseCostPaise,
            mrpPaise: vr.mrpPaise,
            sellingPricePaise: vr.sellingPricePaise,
            taxMode: "unconfigured",
            currency: "INR",
            status: "active",
          },
          { transaction }
        );
      }
      await ImportJob.create(
        {
          id: newId(),
          filename: String(req.file.originalname || "import").slice(0, 191),
          entityType: "products",
          mode: "commit",
          totalRows: rows.length,
          validRows: validRows.length,
          errorRows: 0,
          errorsJson: [],
          createdBy: req.auth.user.id,
          status: "committed",
        },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "products.bulk_imported",
          entityType: "import_job",
          requestId: res.locals.requestId,
          after: { count: validRows.length, filename: req.file.originalname },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });

    return sendOk(res, { mode: "commit", committedCount: validRows.length }, { status: 201 });
  } catch (err) {
    return next(err);
  }
}

async function exportProducts(req, res, next) {
  try {
    const canViewCosts = req.auth.access.sensitiveFlags.canViewCostAndMargins;
    const format = req.query.format === "xlsx" ? "xlsx" : "csv";
    const where = { isTestFixture: false };
    if (req.query.status && req.query.status !== "all") where.status = req.query.status;

    const products = await Product.findAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["slug", "name"] },
        { model: Brand, as: "brand", attributes: ["slug", "name"] },
        { model: ProductPrice, as: "prices", where: { variantId: null, status: "active" }, required: false },
      ],
      order: [["createdAt", "DESC"]],
    });

    // Field-level permission check: strip purchaseCostPaise if unauthorized
    const headers = ["sku", "title", "slug", "brand", "category", "condition_type", "selling_price_rupees", "mrp_rupees", "status"];
    if (canViewCosts) headers.push("purchase_cost_rupees");

    const rows = products.map((p) => {
      const pr = (p.prices || [])[0];
      const obj = {
        sku: p.sku,
        title: p.title,
        slug: p.slug,
        brand: p.brand?.name || "",
        category: p.category?.name || "",
        condition_type: p.conditionType,
        selling_price_rupees: pr ? Number(pr.sellingPricePaise) / 100 : "",
        mrp_rupees: pr && pr.mrpPaise !== null ? Number(pr.mrpPaise) / 100 : "",
        status: p.status,
      };
      if (canViewCosts) {
        obj.purchase_cost_rupees = pr && pr.purchaseCostPaise !== null ? Number(pr.purchaseCostPaise) / 100 : "";
      }
      return obj;
    });

    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.access.roles[0],
      action: "products.exported",
      entityType: "product",
      requestId: res.locals.requestId,
      after: { format, rowCount: rows.length, includedCosts: canViewCosts },
      ipAddress: req.ip,
    });

    if (format === "xlsx") {
      const buf = await buildExportXlsxBuffer(headers, rows);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", 'attachment; filename="neha-products-export.xlsx"');
      return res.send(Buffer.from(buf));
    }
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="neha-products-export.csv"');
    return res.send(toSafeCsv(headers, rows));
  } catch (err) {
    return next(err);
  }
}

module.exports = { downloadTemplate, importProducts, exportProducts };
