"use strict";

const T = { engine: "InnoDB", charset: "utf8mb4", collate: "utf8mb4_0900_ai_ci" };

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const dt = () => ({ type: Sequelize.DATE(3), allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP(3)") });
    const dtNull = () => ({ type: Sequelize.DATE(3), allowNull: true });
    const pk = () => ({ type: Sequelize.CHAR(36), primaryKey: true, allowNull: false });
    const fk = (model, onDelete = "SET NULL", allowNull = true) => ({
      type: Sequelize.CHAR(36),
      allowNull,
      references: { model, key: "id" },
      onUpdate: "CASCADE",
      onDelete,
    });

    // 20. cms_pages (homepage, about, contact, FAQ, policies)
    await queryInterface.createTable("cms_pages", {
      id: pk(),
      slug: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      title: { type: Sequelize.STRING(200), allowNull: false },
      page_type: { type: Sequelize.ENUM("homepage", "info", "policy", "landing"), allowNull: false, defaultValue: "info" },
      content_json: { type: Sequelize.JSON, allowNull: true },
      seo_title: { type: Sequelize.STRING(200), allowNull: true },
      seo_description: { type: Sequelize.STRING(320), allowNull: true },
      is_approved: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("draft", "published", "scheduled", "archived"), allowNull: false, defaultValue: "draft" },
      scheduled_at: dtNull(),
      published_at: dtNull(),
      updated_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 21. cms_sections (reusable homepage/landing sections)
    await queryInterface.createTable("cms_sections", {
      id: pk(),
      page_id: fk("cms_pages", "CASCADE", false),
      section_key: { type: Sequelize.STRING(80), allowNull: false },
      title: { type: Sequelize.STRING(200), allowNull: true },
      subtitle: { type: Sequelize.STRING(400), allowNull: true },
      body_json: { type: Sequelize.JSON, allowNull: true },
      cta_label: { type: Sequelize.STRING(80), allowNull: true },
      cta_url: { type: Sequelize.STRING(255), allowNull: true },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      start_at: dtNull(),
      end_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "published", "scheduled", "archived"), allowNull: false, defaultValue: "draft" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("cms_sections", ["page_id", "display_order"], { name: "idx_cms_sections_page_order" });

    // 22. cms_revisions (full restore/audit trail for CMS & banners)
    await queryInterface.createTable("cms_revisions", {
      id: pk(),
      entity_type: { type: Sequelize.STRING(60), allowNull: false },
      entity_id: { type: Sequelize.CHAR(36), allowNull: false },
      version_num: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      snapshot_json: { type: Sequelize.JSON, allowNull: false },
      created_by: fk("users", "SET NULL", true),
      note: { type: Sequelize.STRING(255), allowNull: true },
      status: { type: Sequelize.ENUM("recorded"), allowNull: false, defaultValue: "recorded" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("cms_revisions", ["entity_type", "entity_id", "version_num"], { name: "idx_cms_rev_entity_ver" });

    // 23. cms_navigation_items (header, mega_menu, mobile, footer)
    await queryInterface.createTable("cms_navigation_items", {
      id: pk(),
      location: { type: Sequelize.ENUM("header", "mega_menu", "mobile", "footer"), allowNull: false },
      parent_id: fk("cms_navigation_items", "SET NULL", true),
      label: { type: Sequelize.STRING(100), allowNull: false },
      href: { type: Sequelize.STRING(255), allowNull: false },
      is_external: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_visible: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_protected: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 24. cms_banners (desktop/tablet/mobile responsive assets)
    await queryInterface.createTable("cms_banners", {
      id: pk(),
      title: { type: Sequelize.STRING(200), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      placement: { type: Sequelize.STRING(60), allowNull: false, defaultValue: "home_hero" },
      desktop_media_id: fk("media_assets", "SET NULL", true),
      tablet_media_id: fk("media_assets", "SET NULL", true),
      mobile_media_id: fk("media_assets", "SET NULL", true),
      alt_text: { type: Sequelize.STRING(255), allowNull: true },
      cta_label: { type: Sequelize.STRING(80), allowNull: true },
      cta_url: { type: Sequelize.STRING(255), allowNull: true },
      display_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      start_at: dtNull(),
      end_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "published", "scheduled", "paused", "archived"), allowNull: false, defaultValue: "draft" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("cms_banners", ["placement", "status", "display_order"], { name: "idx_banners_placement" });

    // 25. advertisements (internal campaigns only — zero external ad networks)
    await queryInterface.createTable("advertisements", {
      id: pk(),
      campaign_name: { type: Sequelize.STRING(150), allowNull: false },
      placement: { type: Sequelize.STRING(60), allowNull: false },
      heading: { type: Sequelize.STRING(200), allowNull: true },
      description: { type: Sequelize.STRING(500), allowNull: true },
      media_id: fk("media_assets", "SET NULL", true),
      cta_label: { type: Sequelize.STRING(80), allowNull: true },
      cta_url: { type: Sequelize.STRING(255), allowNull: true },
      priority: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      start_at: dtNull(),
      end_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "published", "scheduled", "paused", "archived"), allowNull: false, defaultValue: "draft" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 26. offers_coupons (configures Phase 1D promotion engine — zero active fictional coupons seeded)
    await queryInterface.createTable("offers_coupons", {
      id: pk(),
      code: { type: Sequelize.STRING(60), allowNull: true, unique: true },
      title: { type: Sequelize.STRING(160), allowNull: false },
      offer_type: { type: Sequelize.ENUM("coupon", "offer"), allowNull: false, defaultValue: "coupon" },
      discount_type: { type: Sequelize.ENUM("percentage", "fixed", "free_delivery"), allowNull: false },
      value_int: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 }, // % basis or paise
      min_purchase_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      max_discount_paise: { type: Sequelize.BIGINT, allowNull: true },
      scope_type: { type: Sequelize.ENUM("all", "product", "category", "brand"), allowNull: false, defaultValue: "all" },
      scope_ids_json: { type: Sequelize.JSON, allowNull: true },
      min_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      customer_group: { type: Sequelize.STRING(50), allowNull: true },
      usage_limit: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      used_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      start_at: dtNull(),
      end_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "active", "paused", "archived"), allowNull: false, defaultValue: "draft" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 27. import_jobs (audit history for transactional CSV/XLSX bulk imports)
    await queryInterface.createTable("import_jobs", {
      id: pk(),
      filename: { type: Sequelize.STRING(191), allowNull: false },
      entity_type: { type: Sequelize.STRING(40), allowNull: false, defaultValue: "products" },
      mode: { type: Sequelize.ENUM("preview", "commit"), allowNull: false, defaultValue: "preview" },
      total_rows: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      valid_rows: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      error_rows: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      errors_json: { type: Sequelize.JSON, allowNull: true },
      created_by: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("previewed", "committed", "failed"), allowNull: false, defaultValue: "previewed" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
  },

  async down() {
    throw new Error("Automatic destructive down() disabled by DATABASE_SAFETY_POLICY.md.");
  },
};
