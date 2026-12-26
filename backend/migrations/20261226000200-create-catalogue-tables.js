"use strict";

const T = { engine: "InnoDB", charset: "utf8mb4", collate: "utf8mb4_0900_ai_ci" };

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const dt = () => ({ type: Sequelize.DATE(3), allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP(3)") });
    const dtNull = () => ({ type: Sequelize.DATE(3), allowNull: true });
    const pk = () => ({ type: Sequelize.CHAR(36), primaryKey: true, allowNull: false });
    const fk = (model, onDelete = "RESTRICT", allowNull = false) => ({
      type: Sequelize.CHAR(36),
      allowNull,
      references: { model, key: "id" },
      onUpdate: "CASCADE",
      onDelete,
    });

    // 1. media_assets (referenced by categories, brands, products, CMS)
    await queryInterface.createTable("media_assets", {
      id: pk(),
      storage_driver: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "local" },
      storage_key: { type: Sequelize.STRING(191), allowNull: false, unique: true },
      original_name: { type: Sequelize.STRING(191), allowNull: false },
      mime_type: { type: Sequelize.STRING(80), allowNull: false },
      extension: { type: Sequelize.STRING(16), allowNull: false },
      size_bytes: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      width_px: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      height_px: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      alt_text: { type: Sequelize.STRING(255), allowNull: true },
      media_type: { type: Sequelize.ENUM("product", "category", "brand", "cms", "ad", "other"), allowNull: false, defaultValue: "product" },
      checksum_sha256: { type: Sequelize.CHAR(64), allowNull: false },
      uploaded_by: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("media_assets", ["media_type", "status"], { name: "idx_media_type_status" });

    // 2. categories (unified self-referencing hierarchy: root categories + nested subcategories)
    await queryInterface.createTable("categories", {
      id: pk(),
      parent_id: fk("categories", "RESTRICT", true),
      name: { type: Sequelize.STRING(120), allowNull: false },
      slug: { type: Sequelize.STRING(140), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      icon: { type: Sequelize.STRING(60), allowNull: true },
      image_media_id: fk("media_assets", "SET NULL", true),
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_featured: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_visible_nav: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("categories", ["parent_id", "display_order"], { name: "idx_categories_parent_order" });
    await queryInterface.addIndex("categories", ["status", "is_visible_nav"], { name: "idx_categories_status_nav" });

    // 3. brands
    await queryInterface.createTable("brands", {
      id: pk(),
      name: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(140), allowNull: false, unique: true },
      logo_media_id: fk("media_assets", "SET NULL", true),
      description: { type: Sequelize.TEXT, allowNull: true },
      website_url: { type: Sequelize.STRING(255), allowNull: true },
      is_featured: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 4. products
    await queryInterface.createTable("products", {
      id: pk(),
      sku: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      barcode: { type: Sequelize.STRING(80), allowNull: true, unique: true },
      model_number: { type: Sequelize.STRING(120), allowNull: true },
      title: { type: Sequelize.STRING(200), allowNull: false },
      slug: { type: Sequelize.STRING(200), allowNull: false, unique: true },
      brand_id: fk("brands", "SET NULL", true),
      category_id: fk("categories", "RESTRICT", false),
      subcategory_id: fk("categories", "SET NULL", true),
      condition_type: {
        type: Sequelize.ENUM("Brand New", "Open Box", "Refurbished", "Used", "Display Unit"),
        allowNull: false,
        defaultValue: "Brand New",
      },
      condition_grade: { type: Sequelize.STRING(16), allowNull: true },
      battery_health: { type: Sequelize.STRING(40), allowNull: true },
      cosmetic_condition: { type: Sequelize.STRING(120), allowNull: true },
      functional_inspection: { type: Sequelize.STRING(255), allowNull: true },
      included_accessories: { type: Sequelize.TEXT, allowNull: true },
      original_packaging: { type: Sequelize.BOOLEAN, allowNull: true },
      inspection_notes: { type: Sequelize.TEXT, allowNull: true }, // Internal only — NEVER public
      short_desc: { type: Sequelize.STRING(500), allowNull: true },
      full_desc: { type: Sequelize.TEXT, allowNull: true },
      video_url: { type: Sequelize.STRING(255), allowNull: true },
      warranty_config_json: { type: Sequelize.JSON, allowNull: true },
      installation_required: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      shipping_restrictions_json: { type: Sequelize.JSON, allowNull: true },
      dimensions_json: { type: Sequelize.JSON, allowNull: true },
      weight_grams: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      search_keywords: { type: Sequelize.TEXT, allowNull: true },
      seo_title: { type: Sequelize.STRING(200), allowNull: true },
      seo_description: { type: Sequelize.STRING(320), allowNull: true },
      is_featured: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_trending: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      availability_status: {
        type: Sequelize.ENUM("unknown", "enquire", "in_stock", "out_of_stock"),
        allowNull: false,
        defaultValue: "unknown",
      },
      is_test_fixture: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("draft", "active", "inactive", "archived"), allowNull: false, defaultValue: "draft" },
      published_at: dtNull(),
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("products", ["status", "category_id", "subcategory_id"], { name: "idx_products_status_cat" });
    await queryInterface.addIndex("products", ["brand_id", "status"], { name: "idx_products_brand_status" });
    await queryInterface.addIndex("products", ["is_featured", "is_trending", "status"], { name: "idx_products_flags" });
    await queryInterface.addIndex("products", ["title", "model_number", "search_keywords"], {
      name: "ft_products_search",
      type: "FULLTEXT",
    });

    // 5. product_variants (NO independent stock counter — stock lives strictly in Phase 2C ledger)
    await queryInterface.createTable("product_variants", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      sku: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      barcode: { type: Sequelize.STRING(80), allowNull: true, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      combo_key: { type: Sequelize.STRING(255), allowNull: false },
      attributes_json: { type: Sequelize.JSON, allowNull: false },
      condition_type: {
        type: Sequelize.ENUM("Brand New", "Open Box", "Refurbished", "Used", "Display Unit"),
        allowNull: false,
        defaultValue: "Brand New",
      },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("product_variants", {
      fields: ["product_id", "combo_key"],
      type: "unique",
      name: "uq_variants_product_combo",
    });

    // 6. product_attributes
    await queryInterface.createTable("product_attributes", {
      id: pk(),
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      data_type: { type: Sequelize.ENUM("text", "number", "boolean", "select"), allowNull: false, defaultValue: "text" },
      unit: { type: Sequelize.STRING(30), allowNull: true },
      is_filterable: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_variant_axis: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 7. attribute_values
    await queryInterface.createTable("attribute_values", {
      id: pk(),
      attribute_id: fk("product_attributes", "CASCADE", false),
      value: { type: Sequelize.STRING(120), allowNull: false },
      slug: { type: Sequelize.STRING(120), allowNull: false },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("attribute_values", {
      fields: ["attribute_id", "slug"],
      type: "unique",
      name: "uq_attr_val_slug",
    });

    // 8. category_attributes
    await queryInterface.createTable("category_attributes", {
      id: pk(),
      category_id: fk("categories", "CASCADE", false),
      attribute_id: fk("product_attributes", "CASCADE", false),
      is_required_for_publish: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("category_attributes", {
      fields: ["category_id", "attribute_id"],
      type: "unique",
      name: "uq_cat_attr",
    });

    // 9. product_attribute_values
    await queryInterface.createTable("product_attribute_values", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      attribute_id: fk("product_attributes", "CASCADE", false),
      value_text: { type: Sequelize.STRING(255), allowNull: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("product_attribute_values", {
      fields: ["product_id", "attribute_id"],
      type: "unique",
      name: "uq_prod_attr_val",
    });

    // 10. variant_attribute_values
    await queryInterface.createTable("variant_attribute_values", {
      id: pk(),
      variant_id: fk("product_variants", "CASCADE", false),
      attribute_id: fk("product_attributes", "CASCADE", false),
      value_text: { type: Sequelize.STRING(255), allowNull: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("variant_attribute_values", {
      fields: ["variant_id", "attribute_id"],
      type: "unique",
      name: "uq_var_attr_val",
    });

    // 11. product_specifications
    await queryInterface.createTable("product_specifications", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      spec_group: { type: Sequelize.STRING(80), allowNull: false, defaultValue: "General" },
      spec_key: { type: Sequelize.STRING(100), allowNull: false },
      spec_value: { type: Sequelize.STRING(500), allowNull: false },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("product_specifications", ["product_id", "spec_group"], { name: "idx_specs_prod_group" });

    // 12. product_prices (integer paise; single authoritative pricing source)
    await queryInterface.createTable("product_prices", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      variant_id: fk("product_variants", "CASCADE", true),
      purchase_cost_paise: { type: Sequelize.BIGINT, allowNull: true }, // RESTRICTED field
      mrp_paise: { type: Sequelize.BIGINT, allowNull: true },
      selling_price_paise: { type: Sequelize.BIGINT, allowNull: false },
      promo_price_paise: { type: Sequelize.BIGINT, allowNull: true },
      wholesale_price_paise: { type: Sequelize.BIGINT, allowNull: true },
      b2b_price_paise: { type: Sequelize.BIGINT, allowNull: true },
      min_approved_price_paise: { type: Sequelize.BIGINT, allowNull: true },
      tax_mode: { type: Sequelize.ENUM("inclusive", "exclusive", "unconfigured"), allowNull: false, defaultValue: "unconfigured" },
      currency: { type: Sequelize.CHAR(3), allowNull: false, defaultValue: "INR" },
      effective_from: dt(),
      effective_to: dtNull(),
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("product_prices", ["product_id", "variant_id", "status"], { name: "idx_prices_prod_var_status" });

    // 13. product_price_history (append-only audit of price changes)
    await queryInterface.createTable("product_price_history", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      variant_id: fk("product_variants", "SET NULL", true),
      price_type: { type: Sequelize.STRING(40), allowNull: false },
      previous_paise: { type: Sequelize.BIGINT, allowNull: true },
      new_paise: { type: Sequelize.BIGINT, allowNull: false },
      effective_from: dt(),
      changed_by: fk("users", "SET NULL", true),
      reason: { type: Sequelize.STRING(255), allowNull: true },
      approval_status: { type: Sequelize.ENUM("approved", "pending_approval", "rejected"), allowNull: false, defaultValue: "approved" },
      status: { type: Sequelize.ENUM("recorded"), allowNull: false, defaultValue: "recorded" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("product_price_history", ["product_id", "created_at"], { name: "idx_price_hist_prod_time" });

    // 14. product_media & 15. variant_media
    await queryInterface.createTable("product_media", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      media_id: fk("media_assets", "RESTRICT", false),
      is_primary: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("product_media", {
      fields: ["product_id", "media_id"],
      type: "unique",
      name: "uq_product_media_pair",
    });

    await queryInterface.createTable("variant_media", {
      id: pk(),
      variant_id: fk("product_variants", "CASCADE", false),
      media_id: fk("media_assets", "RESTRICT", false),
      is_primary: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("variant_media", {
      fields: ["variant_id", "media_id"],
      type: "unique",
      name: "uq_variant_media_pair",
    });

    // 16. product_tags & 17. product_tag_mappings
    await queryInterface.createTable("product_tags", {
      id: pk(),
      name: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("product_tag_mappings", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      tag_id: fk("product_tags", "CASCADE", false),
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("product_tag_mappings", {
      fields: ["product_id", "tag_id"],
      type: "unique",
      name: "uq_prod_tag",
    });

    // 18. product_relationships
    await queryInterface.createTable("product_relationships", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      related_product_id: fk("products", "CASCADE", false),
      relation_type: { type: Sequelize.ENUM("related", "upsell", "cross_sell", "accessory"), allowNull: false, defaultValue: "related" },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addConstraint("product_relationships", {
      fields: ["product_id", "related_product_id", "relation_type"],
      type: "unique",
      name: "uq_prod_rel",
    });

    // 19. product_slug_history (supports redirects from prior published slugs)
    await queryInterface.createTable("product_slug_history", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      old_slug: { type: Sequelize.STRING(200), allowNull: false, unique: true },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
  },

  async down() {
    throw new Error("Automatic destructive down() disabled by DATABASE_SAFETY_POLICY.md.");
  },
};
