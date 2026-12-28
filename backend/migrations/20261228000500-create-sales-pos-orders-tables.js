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

    // 1. customers (centralized directory across retail, wholesale, business, walk-in, online, guest)
    await queryInterface.createTable("customers", {
      id: pk(),
      customer_number: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      user_id: fk("users", "SET NULL", true),
      customer_type: { type: Sequelize.ENUM("retail", "wholesale", "business", "walk_in", "guest"), allowNull: false, defaultValue: "retail" },
      full_name: { type: Sequelize.STRING(150), allowNull: false },
      business_name: { type: Sequelize.STRING(180), allowNull: true },
      mobile: { type: Sequelize.STRING(25), allowNull: true },
      email: { type: Sequelize.STRING(191), allowNull: true },
      gstin: { type: Sequelize.STRING(20), allowNull: true },
      credit_limit_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 }, // 0 until explicitly authorized
      credit_approved: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      payment_terms: { type: Sequelize.STRING(80), allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM("active", "suspended", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("customers", ["mobile"], { name: "idx_customers_mobile" });
    await queryInterface.addIndex("customers", ["email"], { name: "idx_customers_email" });

    // 2. customer_addresses
    await queryInterface.createTable("customer_addresses", {
      id: pk(),
      customer_id: fk("customers", "CASCADE", false),
      label: { type: Sequelize.ENUM("home", "office", "billing", "shipping", "other"), allowNull: false, defaultValue: "home" },
      recipient_name: { type: Sequelize.STRING(150), allowNull: false },
      mobile: { type: Sequelize.STRING(25), allowNull: false },
      line1: { type: Sequelize.STRING(200), allowNull: false },
      line2: { type: Sequelize.STRING(200), allowNull: true },
      landmark: { type: Sequelize.STRING(120), allowNull: true },
      pincode: { type: Sequelize.STRING(10), allowNull: false },
      city: { type: Sequelize.STRING(100), allowNull: false },
      state: { type: Sequelize.STRING(100), allowNull: false },
      country: { type: Sequelize.STRING(60), allowNull: false, defaultValue: "India" },
      is_default_shipping: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_default_billing: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 3. pc_builds (saved user/customer configurations)
    await queryInterface.createTable("pc_builds", {
      id: pk(),
      share_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      user_id: fk("users", "SET NULL", true),
      customer_id: fk("customers", "SET NULL", true),
      name: { type: Sequelize.STRING(150), allowNull: false },
      build_mode: { type: Sequelize.STRING(60), allowNull: false, defaultValue: "custom" },
      budget_paise: { type: Sequelize.BIGINT, allowNull: true },
      slots_json: { type: Sequelize.JSON, allowNull: false },
      compat_status: { type: Sequelize.ENUM("compatible", "warning", "incompatible", "unknown"), allowNull: false, defaultValue: "unknown" },
      estimated_power_w: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 4. carts & 5. cart_items (server-authoritative — NO trusted client prices!)
    await queryInterface.createTable("carts", {
      id: pk(),
      customer_id: fk("customers", "SET NULL", true),
      user_id: fk("users", "SET NULL", true),
      guest_token_hash: { type: Sequelize.CHAR(64), allowNull: true, unique: true },
      coupon_code: { type: Sequelize.STRING(60), allowNull: true },
      status: { type: Sequelize.ENUM("active", "merged", "converted", "abandoned"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("cart_items", {
      id: pk(),
      cart_id: fk("carts", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      pc_build_id: fk("pc_builds", "SET NULL", true),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      status: { type: Sequelize.ENUM("active", "removed"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("cart_items", ["cart_id", "product_id", "variant_id"], { name: "idx_cart_item_lookup" });

    // 6. delivery_zones
    await queryInterface.createTable("delivery_zones", {
      id: pk(),
      pincode: { type: Sequelize.STRING(10), allowNull: false, unique: true },
      city: { type: Sequelize.STRING(100), allowNull: false },
      state: { type: Sequelize.STRING(100), allowNull: false },
      serviceable: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      delivery_charge_paise: { type: Sequelize.BIGINT, allowNull: true },
      min_order_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      free_delivery_threshold_paise: { type: Sequelize.BIGINT, allowNull: true },
      installation_available: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      estimated_days_label: { type: Sequelize.STRING(60), allowNull: true },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 7. pos_sessions & 8. pos_cash_movements
    await queryInterface.createTable("pos_sessions", {
      id: pk(),
      reference: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      cashier_user_id: fk("users", "RESTRICT", false),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      opening_cash_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      expected_cash_paise: { type: Sequelize.BIGINT, allowNull: true },
      closing_cash_paise: { type: Sequelize.BIGINT, allowNull: true },
      variance_paise: { type: Sequelize.BIGINT, allowNull: true },
      opened_at: dt(),
      closed_at: dtNull(),
      status: { type: Sequelize.ENUM("open", "closed"), allowNull: false, defaultValue: "open" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("pos_cash_movements", {
      id: pk(),
      pos_session_id: fk("pos_sessions", "CASCADE", false),
      movement_type: { type: Sequelize.ENUM("opening", "sale_cash", "cash_in", "cash_out", "refund_cash", "closing"), allowNull: false },
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      reference_id: { type: Sequelize.STRING(80), allowNull: true },
      reason: { type: Sequelize.STRING(255), allowNull: true },
      actor_user_id: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("recorded"), allowNull: false, defaultValue: "recorded" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 9. orders (shared across website, pos, admin_manual, b2b_wholesale, quotation)
    await queryInterface.createTable("orders", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      channel: { type: Sequelize.ENUM("website", "pos", "admin_manual", "b2b_wholesale", "quotation"), allowNull: false, defaultValue: "website" },
      customer_id: fk("customers", "RESTRICT", false),
      user_id: fk("users", "SET NULL", true),
      warehouse_id: fk("warehouses", "SET NULL", true),
      pos_session_id: fk("pos_sessions", "SET NULL", true),
      reservation_id: fk("stock_reservations", "SET NULL", true),
      order_status: {
        type: Sequelize.ENUM(
          "pending", "awaiting_payment", "confirmed", "processing", "packed",
          "ready_for_pickup", "shipped", "out_for_delivery", "delivered",
          "cancelled", "partially_returned", "returned"
        ),
        allowNull: false,
        defaultValue: "pending",
      },
      payment_status: { type: Sequelize.ENUM("unpaid", "pending", "partially_paid", "paid", "failed", "refunded", "partially_refunded"), allowNull: false, defaultValue: "unpaid" },
      fulfillment_status: { type: Sequelize.ENUM("unfulfilled", "partially_fulfilled", "fulfilled", "returned"), allowNull: false, defaultValue: "unfulfilled" },
      refund_status: { type: Sequelize.ENUM("none", "requested", "partially_refunded", "refunded"), allowNull: false, defaultValue: "none" },
      delivery_method: { type: Sequelize.STRING(40), allowNull: false, defaultValue: "standard" },
      shipping_address_json: { type: Sequelize.JSON, allowNull: true },
      billing_address_json: { type: Sequelize.JSON, allowNull: true },
      place_of_supply: { type: Sequelize.STRING(100), allowNull: true },
      coupon_code: { type: Sequelize.STRING(60), allowNull: true },
      subtotal_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      discount_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      delivery_charge_paise: { type: Sequelize.BIGINT, allowNull: true },
      taxable_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      cgst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      sgst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      igst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      tax_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      grand_total_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      currency: { type: Sequelize.CHAR(3), allowNull: false, defaultValue: "INR" },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("orders", ["customer_id", "created_at"], { name: "idx_orders_cust_time" });
    await queryInterface.addIndex("orders", ["channel", "order_status"], { name: "idx_orders_chan_status" });

    // 10. order_items (IMMUTABLE commercial snapshots)
    await queryInterface.createTable("order_items", {
      id: pk(),
      order_id: fk("orders", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      serial_id: fk("inventory_serials", "SET NULL", true),
      title_snapshot: { type: Sequelize.STRING(200), allowNull: false },
      sku_snapshot: { type: Sequelize.STRING(80), allowNull: false },
      variant_snapshot_json: { type: Sequelize.JSON, allowNull: true },
      warranty_snapshot_json: { type: Sequelize.JSON, allowNull: true },
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      fulfilled_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      returned_qty: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unit_price_paise: { type: Sequelize.BIGINT, allowNull: false },
      discount_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      tax_mode: { type: Sequelize.ENUM("inclusive", "exclusive", "unconfigured"), allowNull: false, defaultValue: "unconfigured" },
      tax_rate_bps: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }, // 1800 = 18.00%
      cgst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      sgst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      igst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      line_total_paise: { type: Sequelize.BIGINT, allowNull: false },
      status: { type: Sequelize.ENUM("active", "cancelled", "returned"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 11. order_status_history
    await queryInterface.createTable("order_status_history", {
      id: pk(),
      order_id: fk("orders", "CASCADE", false),
      from_status: { type: Sequelize.STRING(40), allowNull: true },
      to_status: { type: Sequelize.STRING(40), allowNull: false },
      note: { type: Sequelize.STRING(255), allowNull: true },
      actor_user_id: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("recorded"), allowNull: false, defaultValue: "recorded" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 12. payments (NO raw PAN, CVV, UPI PIN, or bank passwords ever stored)
    await queryInterface.createTable("payments", {
      id: pk(),
      order_id: fk("orders", "RESTRICT", false),
      method: { type: Sequelize.ENUM("cash", "upi", "debit_card", "credit_card", "bank_transfer", "cod", "business_credit"), allowNull: false },
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      provider: { type: Sequelize.STRING(40), allowNull: false, defaultValue: "manual" },
      provider_ref: { type: Sequelize.STRING(120), allowNull: true },
      provider_event_id: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      verification_status: { type: Sequelize.ENUM("unverified", "manual_confirmed", "webhook_verified"), allowNull: false, defaultValue: "unverified" },
      status: { type: Sequelize.ENUM("pending", "authorized", "captured", "failed", "cancelled", "partially_refunded", "refunded"), allowNull: false, defaultValue: "pending" },
      confirmed_by: fk("users", "SET NULL", true),
      captured_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 13. fulfillments & 14. fulfillment_items
    await queryInterface.createTable("fulfillments", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      order_id: fk("orders", "RESTRICT", false),
      warehouse_id: fk("warehouses", "RESTRICT", false),
      fulfillment_type: { type: Sequelize.ENUM("ship", "pickup", "local_delivery"), allowNull: false, defaultValue: "ship" },
      tracking_ref: { type: Sequelize.STRING(120), allowNull: true },
      dispatched_at: dtNull(),
      delivered_at: dtNull(),
      status: { type: Sequelize.ENUM("packed", "dispatched", "out_for_delivery", "delivered", "failed", "rto"), allowNull: false, defaultValue: "packed" },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("fulfillment_items", {
      id: pk(),
      fulfillment_id: fk("fulfillments", "CASCADE", false),
      order_item_id: fk("order_items", "RESTRICT", false),
      serial_id: fk("inventory_serials", "SET NULL", true),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 15. delivery_assignments
    await queryInterface.createTable("delivery_assignments", {
      id: pk(),
      order_id: fk("orders", "RESTRICT", false),
      fulfillment_id: fk("fulfillments", "SET NULL", true),
      assignee_name: { type: Sequelize.STRING(120), allowNull: true },
      delivery_status: { type: Sequelize.ENUM("assigned", "out_for_delivery", "delivered", "failed", "reattempt", "rto"), allowNull: false, defaultValue: "assigned" },
      attempts: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      failed_reason: { type: Sequelize.STRING(255), allowNull: true },
      proof_ref: { type: Sequelize.STRING(255), allowNull: true },
      installation_scheduled_at: dtNull(),
      status: { type: Sequelize.ENUM("active", "completed", "cancelled"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 16. returns & 17. return_items
    await queryInterface.createTable("returns", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      order_id: fk("orders", "RESTRICT", false),
      customer_id: fk("customers", "RESTRICT", false),
      return_type: { type: Sequelize.ENUM("return", "replacement", "exchange"), allowNull: false, defaultValue: "return" },
      reason: { type: Sequelize.STRING(255), allowNull: false },
      inspection_status: { type: Sequelize.ENUM("pending", "passed", "damaged", "rejected"), allowNull: false, defaultValue: "pending" },
      inspection_notes: { type: Sequelize.TEXT, allowNull: true },
      approved_by: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("requested", "approved", "received", "completed", "rejected"), allowNull: false, defaultValue: "requested" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("return_items", {
      id: pk(),
      return_id: fk("returns", "CASCADE", false),
      order_item_id: fk("order_items", "RESTRICT", false),
      serial_id: fk("inventory_serials", "SET NULL", true),
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      condition_status: { type: Sequelize.ENUM("resellable", "damaged", "quality_hold"), allowNull: false, defaultValue: "quality_hold" },
      unit_refund_paise: { type: Sequelize.BIGINT, allowNull: false },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 18. refunds (idempotency-guarded, prevents exceeding paid amount)
    await queryInterface.createTable("refunds", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      order_id: fk("orders", "RESTRICT", false),
      return_id: fk("returns", "SET NULL", true),
      payment_id: fk("payments", "SET NULL", true),
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      method: { type: Sequelize.ENUM("original_method", "cash", "bank_transfer", "manual"), allowNull: false, defaultValue: "manual" },
      provider_ref: { type: Sequelize.STRING(120), allowNull: true },
      approved_by: fk("users", "SET NULL", true),
      processed_at: dtNull(),
      status: { type: Sequelize.ENUM("requested", "approved", "processing", "completed", "failed", "rejected"), allowNull: false, defaultValue: "requested" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 19. quotations & 20. quotation_items (B2B + PC Builder)
    await queryInterface.createTable("quotations", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      quote_type: { type: Sequelize.ENUM("b2b", "pc_builder"), allowNull: false, defaultValue: "b2b" },
      customer_id: fk("customers", "RESTRICT", false),
      pc_build_id: fk("pc_builds", "SET NULL", true),
      revision_num: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      subtotal_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      discount_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      tax_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      grand_total_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      valid_until: dtNull(),
      converted_order_id: fk("orders", "SET NULL", true),
      approved_by: fk("users", "SET NULL", true),
      notes: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM("draft", "pending_approval", "approved", "sent", "accepted", "rejected", "expired", "converted"), allowNull: false, defaultValue: "draft" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    await queryInterface.createTable("quotation_items", {
      id: pk(),
      quotation_id: fk("quotations", "CASCADE", false),
      product_id: fk("products", "RESTRICT", false),
      variant_id: fk("product_variants", "RESTRICT", true),
      slot_key: { type: Sequelize.STRING(60), allowNull: true },
      quantity: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      unit_price_paise: { type: Sequelize.BIGINT, allowNull: false },
      discount_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      line_total_paise: { type: Sequelize.BIGINT, allowNull: false },
      status: { type: Sequelize.ENUM("active"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 21. commercial_documents (immutable printable snapshot JSON)
    await queryInterface.createTable("commercial_documents", {
      id: pk(),
      doc_type: {
        type: Sequelize.ENUM("invoice", "pos_receipt", "order_confirmation", "quotation", "challan", "packing_slip", "return_ack", "credit_note", "refund_ack"),
        allowNull: false,
      },
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      order_id: fk("orders", "SET NULL", true),
      quotation_id: fk("quotations", "SET NULL", true),
      return_id: fk("returns", "SET NULL", true),
      refund_id: fk("refunds", "SET NULL", true),
      snapshot_json: { type: Sequelize.JSON, allowNull: false },
      is_draft_watermark: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_by: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("issued", "cancelled"), allowNull: false, defaultValue: "issued" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 22. notifications (duplicate-prevented event queue — external SMS/WhatsApp/Email disabled)
    await queryInterface.createTable("notifications", {
      id: pk(),
      event_key: { type: Sequelize.STRING(140), allowNull: false, unique: true },
      user_id: fk("users", "SET NULL", true),
      channel: { type: Sequelize.ENUM("in_app", "email", "sms", "whatsapp"), allowNull: false, defaultValue: "in_app" },
      template_key: { type: Sequelize.STRING(80), allowNull: false },
      title: { type: Sequelize.STRING(180), allowNull: false },
      payload_json: { type: Sequelize.JSON, allowNull: true },
      delivery_status: { type: Sequelize.ENUM("queued", "disabled_provider", "delivered", "failed"), allowNull: false, defaultValue: "disabled_provider" },
      read_at: dtNull(),
      status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
  },

  async down() {
    throw new Error("Automatic destructive down() disabled by DATABASE_SAFETY_POLICY.md.");
  },
};
