const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const MediaAsset = sequelize.define(
  "MediaAsset",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    storageDriver: { type: DataTypes.STRING(30), defaultValue: "local", field: "storage_driver" },
    storageKey: { type: DataTypes.STRING(191), allowNull: false, unique: true, field: "storage_key" },
    originalName: { type: DataTypes.STRING(191), allowNull: false, field: "original_name" },
    mimeType: { type: DataTypes.STRING(80), allowNull: false, field: "mime_type" },
    extension: { type: DataTypes.STRING(16), allowNull: false },
    sizeBytes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: "size_bytes" },
    widthPx: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: "width_px" },
    heightPx: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: "height_px" },
    altText: { type: DataTypes.STRING(255), allowNull: true, field: "alt_text" },
    mediaType: { type: DataTypes.ENUM("product", "category", "brand", "cms", "ad", "other"), defaultValue: "product", field: "media_type" },
    checksumSha256: { type: DataTypes.CHAR(64), allowNull: false, field: "checksum_sha256" },
    uploadedBy: { type: DataTypes.CHAR(36), allowNull: true, field: "uploaded_by" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
    archivedAt: { type: DataTypes.DATE(3), allowNull: true, field: "archived_at" },
  },
  { tableName: "media_assets" }
);

const Category = sequelize.define(
  "Category",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    parentId: { type: DataTypes.CHAR(36), allowNull: true, field: "parent_id" },
    name: { type: DataTypes.STRING(120), allowNull: false },
    slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    icon: { type: DataTypes.STRING(60), allowNull: true },
    imageMediaId: { type: DataTypes.CHAR(36), allowNull: true, field: "image_media_id" },
    displayOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "display_order" },
    isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_featured" },
    isVisibleNav: { type: DataTypes.BOOLEAN, defaultValue: true, field: "is_visible_nav" },
    status: { type: DataTypes.ENUM("active", "inactive", "archived"), defaultValue: "active" },
    archivedAt: { type: DataTypes.DATE(3), allowNull: true, field: "archived_at" },
  },
  { tableName: "categories" }
);

const Brand = sequelize.define(
  "Brand",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
    logoMediaId: { type: DataTypes.CHAR(36), allowNull: true, field: "logo_media_id" },
    description: { type: DataTypes.TEXT, allowNull: true },
    websiteUrl: { type: DataTypes.STRING(255), allowNull: true, field: "website_url" },
    isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_featured" },
    displayOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "display_order" },
    status: { type: DataTypes.ENUM("active", "inactive", "archived"), defaultValue: "active" },
    archivedAt: { type: DataTypes.DATE(3), allowNull: true, field: "archived_at" },
  },
  { tableName: "brands" }
);

const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    sku: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    barcode: { type: DataTypes.STRING(80), allowNull: true, unique: true },
    modelNumber: { type: DataTypes.STRING(120), allowNull: true, field: "model_number" },
    title: { type: DataTypes.STRING(200), allowNull: false },
    slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
    brandId: { type: DataTypes.CHAR(36), allowNull: true, field: "brand_id" },
    categoryId: { type: DataTypes.CHAR(36), allowNull: false, field: "category_id" },
    subcategoryId: { type: DataTypes.CHAR(36), allowNull: true, field: "subcategory_id" },
    conditionType: { type: DataTypes.ENUM("Brand New", "Open Box", "Refurbished", "Used", "Display Unit"), defaultValue: "Brand New", field: "condition_type" },
    conditionGrade: { type: DataTypes.STRING(16), allowNull: true, field: "condition_grade" },
    batteryHealth: { type: DataTypes.STRING(40), allowNull: true, field: "battery_health" },
    cosmeticCondition: { type: DataTypes.STRING(120), allowNull: true, field: "cosmetic_condition" },
    functionalInspection: { type: DataTypes.STRING(255), allowNull: true, field: "functional_inspection" },
    includedAccessories: { type: DataTypes.TEXT, allowNull: true, field: "included_accessories" },
    originalPackaging: { type: DataTypes.BOOLEAN, allowNull: true, field: "original_packaging" },
    inspectionNotes: { type: DataTypes.TEXT, allowNull: true, field: "inspection_notes" },
    shortDesc: { type: DataTypes.STRING(500), allowNull: true, field: "short_desc" },
    fullDesc: { type: DataTypes.TEXT, allowNull: true, field: "full_desc" },
    videoUrl: { type: DataTypes.STRING(255), allowNull: true, field: "video_url" },
    warrantyConfigJson: { type: DataTypes.JSON, allowNull: true, field: "warranty_config_json" },
    installationRequired: { type: DataTypes.BOOLEAN, defaultValue: false, field: "installation_required" },
    shippingRestrictionsJson: { type: DataTypes.JSON, allowNull: true, field: "shipping_restrictions_json" },
    dimensionsJson: { type: DataTypes.JSON, allowNull: true, field: "dimensions_json" },
    weightGrams: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: "weight_grams" },
    searchKeywords: { type: DataTypes.TEXT, allowNull: true, field: "search_keywords" },
    seoTitle: { type: DataTypes.STRING(200), allowNull: true, field: "seo_title" },
    seoDescription: { type: DataTypes.STRING(320), allowNull: true, field: "seo_description" },
    isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_featured" },
    isTrending: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_trending" },
    availabilityStatus: { type: DataTypes.ENUM("unknown", "enquire", "in_stock", "out_of_stock"), defaultValue: "unknown", field: "availability_status" },
    isTestFixture: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_test_fixture" },
    status: { type: DataTypes.ENUM("draft", "active", "inactive", "archived"), defaultValue: "draft" },
    publishedAt: { type: DataTypes.DATE(3), allowNull: true, field: "published_at" },
    archivedAt: { type: DataTypes.DATE(3), allowNull: true, field: "archived_at" },
  },
  { tableName: "products" }
);

const ProductVariant = sequelize.define(
  "ProductVariant",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    productId: { type: DataTypes.CHAR(36), allowNull: false, field: "product_id" },
    sku: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    barcode: { type: DataTypes.STRING(80), allowNull: true, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    comboKey: { type: DataTypes.STRING(255), allowNull: false, field: "combo_key" },
    attributesJson: { type: DataTypes.JSON, allowNull: false, field: "attributes_json" },
    conditionType: { type: DataTypes.ENUM("Brand New", "Open Box", "Refurbished", "Used", "Display Unit"), defaultValue: "Brand New", field: "condition_type" },
    status: { type: DataTypes.ENUM("active", "inactive", "archived"), defaultValue: "active" },
    archivedAt: { type: DataTypes.DATE(3), allowNull: true, field: "archived_at" },
  },
  { tableName: "product_variants" }
);

const ProductAttribute = sequelize.define(
  "ProductAttribute",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    dataType: { type: DataTypes.ENUM("text", "number", "boolean", "select"), defaultValue: "text", field: "data_type" },
    unit: { type: DataTypes.STRING(30), allowNull: true },
    isFilterable: { type: DataTypes.BOOLEAN, defaultValue: true, field: "is_filterable" },
    isVariantAxis: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_variant_axis" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "product_attributes" }
);

const ProductSpecification = sequelize.define(
  "ProductSpecification",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    productId: { type: DataTypes.CHAR(36), allowNull: false, field: "product_id" },
    specGroup: { type: DataTypes.STRING(80), defaultValue: "General", field: "spec_group" },
    specKey: { type: DataTypes.STRING(100), allowNull: false, field: "spec_key" },
    specValue: { type: DataTypes.STRING(500), allowNull: false, field: "spec_value" },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "sort_order" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "product_specifications" }
);

const ProductPrice = sequelize.define(
  "ProductPrice",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    productId: { type: DataTypes.CHAR(36), allowNull: false, field: "product_id" },
    variantId: { type: DataTypes.CHAR(36), allowNull: true, field: "variant_id" },
    purchaseCostPaise: { type: DataTypes.BIGINT, allowNull: true, field: "purchase_cost_paise" },
    mrpPaise: { type: DataTypes.BIGINT, allowNull: true, field: "mrp_paise" },
    sellingPricePaise: { type: DataTypes.BIGINT, allowNull: false, field: "selling_price_paise" },
    promoPricePaise: { type: DataTypes.BIGINT, allowNull: true, field: "promo_price_paise" },
    wholesalePricePaise: { type: DataTypes.BIGINT, allowNull: true, field: "wholesale_price_paise" },
    b2bPricePaise: { type: DataTypes.BIGINT, allowNull: true, field: "b2b_price_paise" },
    minApprovedPricePaise: { type: DataTypes.BIGINT, allowNull: true, field: "min_approved_price_paise" },
    taxMode: { type: DataTypes.ENUM("inclusive", "exclusive", "unconfigured"), defaultValue: "unconfigured", field: "tax_mode" },
    currency: { type: DataTypes.CHAR(3), defaultValue: "INR" },
    effectiveFrom: { type: DataTypes.DATE(3), defaultValue: DataTypes.NOW, field: "effective_from" },
    effectiveTo: { type: DataTypes.DATE(3), allowNull: true, field: "effective_to" },
    status: { type: DataTypes.ENUM("active", "inactive", "archived"), defaultValue: "active" },
  },
  { tableName: "product_prices" }
);

const ProductPriceHistory = sequelize.define(
  "ProductPriceHistory",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    productId: { type: DataTypes.CHAR(36), allowNull: false, field: "product_id" },
    variantId: { type: DataTypes.CHAR(36), allowNull: true, field: "variant_id" },
    priceType: { type: DataTypes.STRING(40), allowNull: false, field: "price_type" },
    previousPaise: { type: DataTypes.BIGINT, allowNull: true, field: "previous_paise" },
    newPaise: { type: DataTypes.BIGINT, allowNull: false, field: "new_paise" },
    effectiveFrom: { type: DataTypes.DATE(3), defaultValue: DataTypes.NOW, field: "effective_from" },
    changedBy: { type: DataTypes.CHAR(36), allowNull: true, field: "changed_by" },
    reason: { type: DataTypes.STRING(255), allowNull: true },
    approvalStatus: { type: DataTypes.ENUM("approved", "pending_approval", "rejected"), defaultValue: "approved", field: "approval_status" },
    status: { type: DataTypes.ENUM("recorded"), defaultValue: "recorded" },
  },
  { tableName: "product_price_history" }
);

const ProductMedia = sequelize.define(
  "ProductMedia",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    productId: { type: DataTypes.CHAR(36), allowNull: false, field: "product_id" },
    mediaId: { type: DataTypes.CHAR(36), allowNull: false, field: "media_id" },
    isPrimary: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_primary" },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "sort_order" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "product_media" }
);

const VariantMedia = sequelize.define(
  "VariantMedia",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    variantId: { type: DataTypes.CHAR(36), allowNull: false, field: "variant_id" },
    mediaId: { type: DataTypes.CHAR(36), allowNull: false, field: "media_id" },
    isPrimary: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_primary" },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "sort_order" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "variant_media" }
);

const ProductSlugHistory = sequelize.define(
  "ProductSlugHistory",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    productId: { type: DataTypes.CHAR(36), allowNull: false, field: "product_id" },
    oldSlug: { type: DataTypes.STRING(200), allowNull: false, unique: true, field: "old_slug" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "product_slug_history" }
);

const CmsPage = sequelize.define(
  "CmsPage",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    pageType: { type: DataTypes.ENUM("homepage", "info", "policy", "landing"), defaultValue: "info", field: "page_type" },
    contentJson: { type: DataTypes.JSON, allowNull: true, field: "content_json" },
    seoTitle: { type: DataTypes.STRING(200), allowNull: true, field: "seo_title" },
    seoDescription: { type: DataTypes.STRING(320), allowNull: true, field: "seo_description" },
    isApproved: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_approved" },
    status: { type: DataTypes.ENUM("draft", "published", "scheduled", "archived"), defaultValue: "draft" },
    scheduledAt: { type: DataTypes.DATE(3), allowNull: true, field: "scheduled_at" },
    publishedAt: { type: DataTypes.DATE(3), allowNull: true, field: "published_at" },
    updatedBy: { type: DataTypes.CHAR(36), allowNull: true, field: "updated_by" },
  },
  { tableName: "cms_pages" }
);

const CmsSection = sequelize.define(
  "CmsSection",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    pageId: { type: DataTypes.CHAR(36), allowNull: false, field: "page_id" },
    sectionKey: { type: DataTypes.STRING(80), allowNull: false, field: "section_key" },
    title: { type: DataTypes.STRING(200), allowNull: true },
    subtitle: { type: DataTypes.STRING(400), allowNull: true },
    bodyJson: { type: DataTypes.JSON, allowNull: true, field: "body_json" },
    ctaLabel: { type: DataTypes.STRING(80), allowNull: true, field: "cta_label" },
    ctaUrl: { type: DataTypes.STRING(255), allowNull: true, field: "cta_url" },
    displayOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "display_order" },
    isEnabled: { type: DataTypes.BOOLEAN, defaultValue: true, field: "is_enabled" },
    startAt: { type: DataTypes.DATE(3), allowNull: true, field: "start_at" },
    endAt: { type: DataTypes.DATE(3), allowNull: true, field: "end_at" },
    status: { type: DataTypes.ENUM("draft", "published", "scheduled", "archived"), defaultValue: "draft" },
  },
  { tableName: "cms_sections" }
);

const CmsRevision = sequelize.define(
  "CmsRevision",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    entityType: { type: DataTypes.STRING(60), allowNull: false, field: "entity_type" },
    entityId: { type: DataTypes.CHAR(36), allowNull: false, field: "entity_id" },
    versionNum: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: "version_num" },
    snapshotJson: { type: DataTypes.JSON, allowNull: false, field: "snapshot_json" },
    createdBy: { type: DataTypes.CHAR(36), allowNull: true, field: "created_by" },
    note: { type: DataTypes.STRING(255), allowNull: true },
    status: { type: DataTypes.ENUM("recorded"), defaultValue: "recorded" },
  },
  { tableName: "cms_revisions" }
);

const CmsNavigationItem = sequelize.define(
  "CmsNavigationItem",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    location: { type: DataTypes.ENUM("header", "mega_menu", "mobile", "footer"), allowNull: false },
    parentId: { type: DataTypes.CHAR(36), allowNull: true, field: "parent_id" },
    label: { type: DataTypes.STRING(100), allowNull: false },
    href: { type: DataTypes.STRING(255), allowNull: false },
    isExternal: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_external" },
    displayOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "display_order" },
    isVisible: { type: DataTypes.BOOLEAN, defaultValue: true, field: "is_visible" },
    isProtected: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_protected" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "cms_navigation_items" }
);

const CmsBanner = sequelize.define(
  "CmsBanner",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.STRING(500), allowNull: true },
    placement: { type: DataTypes.STRING(60), defaultValue: "home_hero" },
    desktopMediaId: { type: DataTypes.CHAR(36), allowNull: true, field: "desktop_media_id" },
    tabletMediaId: { type: DataTypes.CHAR(36), allowNull: true, field: "tablet_media_id" },
    mobileMediaId: { type: DataTypes.CHAR(36), allowNull: true, field: "mobile_media_id" },
    altText: { type: DataTypes.STRING(255), allowNull: true, field: "alt_text" },
    ctaLabel: { type: DataTypes.STRING(80), allowNull: true, field: "cta_label" },
    ctaUrl: { type: DataTypes.STRING(255), allowNull: true, field: "cta_url" },
    displayOrder: { type: DataTypes.INTEGER, defaultValue: 0, field: "display_order" },
    startAt: { type: DataTypes.DATE(3), allowNull: true, field: "start_at" },
    endAt: { type: DataTypes.DATE(3), allowNull: true, field: "end_at" },
    status: { type: DataTypes.ENUM("draft", "published", "scheduled", "paused", "archived"), defaultValue: "draft" },
  },
  { tableName: "cms_banners" }
);

const Advertisement = sequelize.define(
  "Advertisement",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    campaignName: { type: DataTypes.STRING(150), allowNull: false, field: "campaign_name" },
    placement: { type: DataTypes.STRING(60), allowNull: false },
    heading: { type: DataTypes.STRING(200), allowNull: true },
    description: { type: DataTypes.STRING(500), allowNull: true },
    mediaId: { type: DataTypes.CHAR(36), allowNull: true, field: "media_id" },
    ctaLabel: { type: DataTypes.STRING(80), allowNull: true, field: "cta_label" },
    ctaUrl: { type: DataTypes.STRING(255), allowNull: true, field: "cta_url" },
    priority: { type: DataTypes.INTEGER, defaultValue: 0 },
    startAt: { type: DataTypes.DATE(3), allowNull: true, field: "start_at" },
    endAt: { type: DataTypes.DATE(3), allowNull: true, field: "end_at" },
    status: { type: DataTypes.ENUM("draft", "published", "scheduled", "paused", "archived"), defaultValue: "draft" },
  },
  { tableName: "advertisements" }
);

const OfferCoupon = sequelize.define(
  "OfferCoupon",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    code: { type: DataTypes.STRING(60), allowNull: true, unique: true },
    title: { type: DataTypes.STRING(160), allowNull: false },
    offerType: { type: DataTypes.ENUM("coupon", "offer"), defaultValue: "coupon", field: "offer_type" },
    discountType: { type: DataTypes.ENUM("percentage", "fixed", "free_delivery"), allowNull: false, field: "discount_type" },
    valueInt: { type: DataTypes.BIGINT, defaultValue: 0, field: "value_int" },
    minPurchasePaise: { type: DataTypes.BIGINT, defaultValue: 0, field: "min_purchase_paise" },
    maxDiscountPaise: { type: DataTypes.BIGINT, allowNull: true, field: "max_discount_paise" },
    scopeType: { type: DataTypes.ENUM("all", "product", "category", "brand"), defaultValue: "all", field: "scope_type" },
    scopeIdsJson: { type: DataTypes.JSON, allowNull: true, field: "scope_ids_json" },
    minQty: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 1, field: "min_qty" },
    customerGroup: { type: DataTypes.STRING(50), allowNull: true, field: "customer_group" },
    usageLimit: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: "usage_limit" },
    usedCount: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: "used_count" },
    startAt: { type: DataTypes.DATE(3), allowNull: true, field: "start_at" },
    endAt: { type: DataTypes.DATE(3), allowNull: true, field: "end_at" },
    status: { type: DataTypes.ENUM("draft", "active", "paused", "archived"), defaultValue: "draft" },
  },
  { tableName: "offers_coupons" }
);

const ImportJob = sequelize.define(
  "ImportJob",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    filename: { type: DataTypes.STRING(191), allowNull: false },
    entityType: { type: DataTypes.STRING(40), defaultValue: "products", field: "entity_type" },
    mode: { type: DataTypes.ENUM("preview", "commit"), defaultValue: "preview" },
    totalRows: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: "total_rows" },
    validRows: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: "valid_rows" },
    errorRows: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: "error_rows" },
    errorsJson: { type: DataTypes.JSON, allowNull: true, field: "errors_json" },
    createdBy: { type: DataTypes.CHAR(36), allowNull: true, field: "created_by" },
    status: { type: DataTypes.ENUM("previewed", "committed", "failed"), defaultValue: "previewed" },
  },
  { tableName: "import_jobs" }
);

// Associations
Category.hasMany(Category, { foreignKey: "parentId", as: "subcategories" });
Category.belongsTo(Category, { foreignKey: "parentId", as: "parent" });
Category.belongsTo(MediaAsset, { foreignKey: "imageMediaId", as: "image" });
Brand.belongsTo(MediaAsset, { foreignKey: "logoMediaId", as: "logo" });

Product.belongsTo(Brand, { foreignKey: "brandId", as: "brand" });
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });
Product.belongsTo(Category, { foreignKey: "subcategoryId", as: "subcategory" });
Product.hasMany(ProductVariant, { foreignKey: "productId", as: "variants" });
ProductVariant.belongsTo(Product, { foreignKey: "productId", as: "product" });
Product.hasMany(ProductSpecification, { foreignKey: "productId", as: "specifications" });
Product.hasMany(ProductPrice, { foreignKey: "productId", as: "prices" });
Product.hasMany(ProductPriceHistory, { foreignKey: "productId", as: "priceHistory" });
Product.hasMany(ProductMedia, { foreignKey: "productId", as: "mediaLinks" });
ProductMedia.belongsTo(MediaAsset, { foreignKey: "mediaId", as: "media" });
ProductVariant.hasMany(VariantMedia, { foreignKey: "variantId", as: "mediaLinks" });
VariantMedia.belongsTo(MediaAsset, { foreignKey: "mediaId", as: "media" });
Product.hasMany(ProductSlugHistory, { foreignKey: "productId", as: "slugHistory" });

CmsPage.hasMany(CmsSection, { foreignKey: "pageId", as: "sections" });
CmsBanner.belongsTo(MediaAsset, { foreignKey: "desktopMediaId", as: "desktopMedia" });
CmsBanner.belongsTo(MediaAsset, { foreignKey: "tabletMediaId", as: "tabletMedia" });
CmsBanner.belongsTo(MediaAsset, { foreignKey: "mobileMediaId", as: "mobileMedia" });
Advertisement.belongsTo(MediaAsset, { foreignKey: "mediaId", as: "media" });

module.exports = {
  MediaAsset,
  Category,
  Brand,
  Product,
  ProductVariant,
  ProductAttribute,
  ProductSpecification,
  ProductPrice,
  ProductPriceHistory,
  ProductMedia,
  VariantMedia,
  ProductSlugHistory,
  CmsPage,
  CmsSection,
  CmsRevision,
  CmsNavigationItem,
  CmsBanner,
  Advertisement,
  OfferCoupon,
  ImportJob,
};
