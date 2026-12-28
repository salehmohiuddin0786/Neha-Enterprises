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

    // 1. locations
    await queryInterface.createTable("locations", {
      id: pk(),
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      location_type: { type: Sequelize.ENUM("showroom", "retail_store", "warehouse", "service_centre", "pickup"), allowNull: false, defaultValue: "warehouse" },
      address_json: { type: Sequelize.JSON, allowNull: true },
      contact_phone: { type: Sequelize.STRING(30), allowNull: true },
      contact_email: { type: Sequelize.STRING(191), allowNull: true },
      manager_user_id: fk("users", "SET NULL", true),
      operating_hours: { type: Sequelize.STRING(160), allowNull: true },
      inventory_eligible: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 2. warehouses
    await queryInterface.createTable("warehouses", {
      id: pk(),
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      location_id: fk("locations", "RESTRICT", false),
      capacity_units: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      tracks_positions: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 3. warehouse_zones (optional zone/rack/bin)
    await queryInterface.createTable("warehouse_zones", {
      id: pk(),
      warehouse_id: fk("warehouses", "CASCADE", false),
      zone_code: { type: Sequelize.STRING(40), allowNull: false },
      rack_code: { type: Sequelize.STRING(40), allowNull: true },
      bin_code: { type: Sequelize.STRING(40), allowNull: true },
      description: { type: Sequelize.STRING(200), allowNull: true },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 4. product_tracking_configs (product/variant tracking mode + reorder thresholds)
    await queryInterface.createTable("product_tracking_configs", {
      id: pk(),
      product_id: fk("products", "CASCADE", false),
      variant_id: fk("product_variants", "CASCADE", true),
      tracking_mode: {
        type: Sequelize.ENUM("quantity", "serial", "imei", "serial_and_imei", "non_stock"),
        allowNull: false,
        defaultValue: "quantity",
      },
      reorder_threshold: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      min_stock: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      max_stock: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      reorder_quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      allow_backorder: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      requires_inspection: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("product_tracking_configs", ["product_id", "variant_id"], { name: "idx_track_prod_var" });

    // 5. document_sequences (concurrency-safe numbering)
    await queryInterface.createTable("document_sequences", {
      id: pk(),
      doc_type: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      prefix: { type: Sequelize.STRING(30), allowNull: false },
      next_number: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      pad_length: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 6 },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 6. stock_movements (AUTHORITATIVE APPEND-ONLY PERPETUAL LEDGER)
    await queryInterface.createTable("stock_movements", {
      id: pk(),
      idempotency_key: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      movement_type: {
        type: Sequelize.ENUM(
          "opening", "purchase_receipt", "purchase_return",
          "sales_issue", "sales_return",
          "reserve", "release_reserve",
          "transfer_dispatch", "transfer_receipt",
          "adj_positive", "adj_negative",
          "damage", "repair", "quality_hold", "quality_release",
          "count_adj"
        ),
        allowNull: false,
      },
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      unit_cost_paise: { type: Sequelize.BIGINT, allowNull: true },
      reference_type: { type: Sequelize.STRING(50), allowNull: true },
      reference_id: { type: Sequelize.STRING(80), allowNull: true },
      reason: { type: Sequelize.STRING(255), allowNull: true },
      actor_user_id: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("posted"), allowNull: false, defaultValue: "posted" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("stock_movements", ["product_id", "variant_id", "warehouse_id"], { name: "idx_sm_prod_var_wh" });
    await queryInterface.addIndex("stock_movements", ["reference_type", "reference_id"], { name: "idx_sm_ref" });

    // 7. stock_balances (atomically updated projection reconciled against stock_movements)
    await queryInterface.createTable("stock_balances", {
      id: pk(),
      balance_key: { type: Sequelize.STRING(140), allowNull: false, unique: true },
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      physical_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      sellable_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      reserved_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      available_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      damaged_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      quality_hold_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      repair_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      in_transit_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      return_pending_qty: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 8. stock_reservations & 9. stock_reservation_items
    await queryInterface.createTable("stock_reservations", {
      id: pk(),
      reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      purpose: { type: Sequelize.STRING(50), allowNull: false, defaultValue: "checkout" },
      expires_at: dtNull(),
      status: { type: Sequelize.ENUM("active", "released", "consumed", "expired"), allowNull: false, defaultValue: "active" },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("stock_reservation_items", {
      id: pk(),
      reservation_id: fk("stock_reservations", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      status: { type: Sequelize.ENUM("active", "released", "consumed"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 10. inventory_cost_layers (FIFO / Weighted-Avg / Specific ID layers)
    await queryInterface.createTable("inventory_cost_layers", {
      id: pk(),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      source_type: { type: Sequelize.STRING(40), allowNull: false },
      source_id: { type: Sequelize.STRING(80), allowNull: true },
      received_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      remaining_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      unit_cost_paise: { type: Sequelize.BIGINT, allowNull: false },
      landed_cost_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      received_at: dt(),
      status: { type: Sequelize.ENUM("open", "exhausted"), allowNull: false, defaultValue: "open" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("inventory_cost_layers", ["product_id", "variant_id", "warehouse_id", "received_at"], { name: "idx_cost_fifo" });

    // 11. suppliers & 12. supplier_products
    await queryInterface.createTable("suppliers", {
      id: pk(),
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      legal_name: { type: Sequelize.STRING(180), allowNull: false },
      display_name: { type: Sequelize.STRING(150), allowNull: false },
      contact_person: { type: Sequelize.STRING(120), allowNull: true },
      mobile: { type: Sequelize.STRING(25), allowNull: true },
      email: { type: Sequelize.STRING(191), allowNull: true },
      billing_address_json: { type: Sequelize.JSON, allowNull: true },
      shipping_address_json: { type: Sequelize.JSON, allowNull: true },
      gstin: { type: Sequelize.STRING(20), allowNull: true },
      pan: { type: Sequelize.STRING(16), allowNull: true },
      payment_terms: { type: Sequelize.STRING(100), allowNull: true },
      credit_limit_paise: { type: Sequelize.BIGINT, allowNull: true },
      supplied_categories_json: { type: Sequelize.JSON, allowNull: true },
      internal_notes: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      archived_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("supplier_products", {
      id: pk(),
      supplier_id: fk("suppliers", "CASCADE", false),
      product_id: fk("products", "CASCADE", false),
      variant_id: fk("product_variants", "CASCADE", true),
      supplier_sku: { type: Sequelize.STRING(80), allowNull: true },
      last_purchase_cost_paise: { type: Sequelize.BIGINT, allowNull: true },
      moq: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      lead_time_days: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      warranty_terms: { type: Sequelize.STRING(255), allowNull: true },
      is_preferred: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 13. purchase_orders & 14. purchase_order_items
    await queryInterface.createTable("purchase_orders", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      supplier_id: fk("suppliers", "RESTRICT", false),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      purchase_date: { type: Sequelize.DATEONLY, allowNull: false },
      expected_date: { type: Sequelize.DATEONLY, allowNull: true },
      subtotal_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      discount_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      tax_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      freight_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      other_charges_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      grand_total_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      payment_terms: { type: Sequelize.STRING(100), allowNull: true },
      internal_notes: { type: Sequelize.TEXT, allowNull: true },
      approved_by: fk("users", "SET NULL", true),
      approved_at: dtNull(),
      status: {
        type: Sequelize.ENUM("draft", "pending_approval", "approved", "ordered", "partially_received", "fully_received", "closed", "cancelled"),
        allowNull: false,
        defaultValue: "draft",
      },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("purchase_order_items", {
      id: pk(),
      purchase_order_id: fk("purchase_orders", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      ordered_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      received_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unit_cost_paise: { type: Sequelize.BIGINT, allowNull: false },
      line_discount_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      line_total_paise: { type: Sequelize.BIGINT, allowNull: false },
      status: { type: Sequelize.ENUM("open", "partially_received", "received", "cancelled"), allowNull: false, defaultValue: "open" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 15. goods_receipts & 16. goods_receipt_items
    await queryInterface.createTable("goods_receipts", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      purchase_order_id: fk("purchase_orders", "RESTRICT", false),
      supplier_id: fk("suppliers", "RESTRICT", false),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      supplier_invoice_ref: { type: Sequelize.STRING(100), allowNull: true },
      receipt_date: { type: Sequelize.DATEONLY, allowNull: false },
      approved_by: fk("users", "SET NULL", true),
      posted_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "posted", "reversed"), allowNull: false, defaultValue: "draft" },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("goods_receipt_items", {
      id: pk(),
      goods_receipt_id: fk("goods_receipts", "CASCADE", false),
      po_item_id: fk("purchase_order_items", "RESTRICT", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      received_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      accepted_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      rejected_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      damaged_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unit_cost_paise: { type: Sequelize.BIGINT, allowNull: false },
      requires_inspection: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("posted"), allowNull: false, defaultValue: "posted" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 17. inventory_serials & 18. inventory_serial_events (ENCRYPTED AT REST!)
    await queryInterface.createTable("inventory_serials", {
      id: pk(),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      supplier_id: fk("suppliers", "SET NULL", true),
      goods_receipt_id: fk("goods_receipts", "SET NULL", true),
      serial_enc: { type: Sequelize.TEXT, allowNull: true },
      serial_hash: { type: Sequelize.CHAR(64), allowNull: true, unique: true },
      serial_masked: { type: Sequelize.STRING(60), allowNull: true },
      imei1_enc: { type: Sequelize.TEXT, allowNull: true },
      imei1_hash: { type: Sequelize.CHAR(64), allowNull: true, unique: true },
      imei1_masked: { type: Sequelize.STRING(60), allowNull: true },
      imei2_enc: { type: Sequelize.TEXT, allowNull: true },
      imei2_hash: { type: Sequelize.CHAR(64), allowNull: true, unique: true },
      imei2_masked: { type: Sequelize.STRING(60), allowNull: true },
      key_version: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "v1" },
      condition_type: { type: Sequelize.ENUM("Brand New", "Open Box", "Refurbished", "Used", "Display Unit"), allowNull: false, defaultValue: "Brand New" },
      cosmetic_grade: { type: Sequelize.STRING(20), allowNull: true },
      battery_health: { type: Sequelize.STRING(40), allowNull: true },
      acquisition_cost_paise: { type: Sequelize.BIGINT, allowNull: true },
      inspection_status: { type: Sequelize.ENUM("pending", "passed", "failed", "repair_required", "supplier_return"), allowNull: false, defaultValue: "pending" },
      inspection_notes: { type: Sequelize.TEXT, allowNull: true },
      device_status: { type: Sequelize.ENUM("in_stock", "quality_hold", "reserved", "in_transit", "damaged", "repair", "returned", "sold"), allowNull: false, defaultValue: "quality_hold" },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("inventory_serial_events", {
      id: pk(),
      serial_id: fk("inventory_serials", "CASCADE", false),
      event_type: { type: Sequelize.STRING(50), allowNull: false },
      from_status: { type: Sequelize.STRING(40), allowNull: true },
      to_status: { type: Sequelize.STRING(40), allowNull: true },
      notes: { type: Sequelize.STRING(255), allowNull: true },
      actor_user_id: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("recorded"), allowNull: false, defaultValue: "recorded" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 19. purchase_returns & 20. purchase_return_items
    await queryInterface.createTable("purchase_returns", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      goods_receipt_id: fk("goods_receipts", "RESTRICT", false),
      supplier_id: fk("suppliers", "RESTRICT", false),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      reason: { type: Sequelize.STRING(255), allowNull: false },
      credit_note_ref: { type: Sequelize.STRING(100), allowNull: true },
      total_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("draft", "approved", "dispatched", "cancelled"), allowNull: false, defaultValue: "draft" },
      approved_by: fk("users", "SET NULL", true),
      posted_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("purchase_return_items", {
      id: pk(),
      purchase_return_id: fk("purchase_returns", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      unit_cost_paise: { type: Sequelize.BIGINT, allowNull: false },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 21. stock_transfers & 22. stock_transfer_items
    await queryInterface.createTable("stock_transfers", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      source_warehouse_id: fk("warehouses", "RESTRICT", false),
      dest_warehouse_id: fk("warehouses", "RESTRICT", false),
      reason: { type: Sequelize.STRING(255), allowNull: true },
      approved_by: fk("users", "SET NULL", true),
      dispatched_at: dtNull(),
      received_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "pending_approval", "approved", "dispatched", "partially_received", "received", "cancelled"), allowNull: false, defaultValue: "draft" },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("stock_transfer_items", {
      id: pk(),
      transfer_id: fk("stock_transfers", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      requested_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      dispatched_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      received_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unit_cost_paise: { type: Sequelize.BIGINT, allowNull: true },
      status: { type: Sequelize.ENUM("open", "dispatched", "partially_received", "received"), allowNull: false, defaultValue: "open" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 23. stock_adjustments & 24. stock_adjustment_items
    await queryInterface.createTable("stock_adjustments", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      warehouse_id: fk("warehouses", "RESTRICT", false),
      adjustment_type: { type: Sequelize.ENUM("positive", "negative", "damage", "repair", "quality_hold", "quality_release"), allowNull: false },
      reason: { type: Sequelize.STRING(255), allowNull: false },
      supporting_ref: { type: Sequelize.STRING(100), allowNull: true },
      requested_by: fk("users", "SET NULL", true),
      approved_by: fk("users", "SET NULL", true),
      posted_at: dtNull(),
      status: { type: Sequelize.ENUM("draft", "approved", "posted", "rejected"), allowNull: false, defaultValue: "draft" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("stock_adjustment_items", {
      id: pk(),
      adjustment_id: fk("stock_adjustments", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 25. stock_counts & 26. stock_count_items + 27. accounting_event_outbox
    await queryInterface.createTable("stock_counts", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      warehouse_id: fk("warehouses", "RESTRICT", false),
      count_type: { type: Sequelize.ENUM("full", "category", "cycle"), allowNull: false, defaultValue: "cycle" },
      approved_by: fk("users", "SET NULL", true),
      posted_at: dtNull(),
      status: { type: Sequelize.ENUM("open", "counted", "approved", "posted"), allowNull: false, defaultValue: "open" },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("stock_count_items", {
      id: pk(),
      count_id: fk("stock_counts", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      expected_qty: { type: Sequelize.INTEGER, allowNull: false },
      counted_qty: { type: Sequelize.INTEGER, allowNull: true },
      variance_qty: { type: Sequelize.INTEGER, allowNull: true },
      status: { type: Sequelize.ENUM("pending", "counted", "adjusted"), allowNull: false, defaultValue: "pending" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("accounting_event_outbox", {
      id: pk(),
      event_key: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      event_type: { type: Sequelize.STRING(60), allowNull: false },
      entity_type: { type: Sequelize.STRING(60), allowNull: false },
      entity_id: { type: Sequelize.STRING(80), allowNull: false },
      payload_json: { type: Sequelize.JSON, allowNull: false },
      status: { type: Sequelize.ENUM("pending", "processed"), allowNull: false, defaultValue: "pending" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
  },

  async down() {
    throw new Error("Automatic destructive down() disabled by DATABASE_SAFETY_POLICY.md.");
  },
};
