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

    // Additive columns on existing accounting_event_outbox for reliable locking, retries & DLQ
    const outboxDesc = await queryInterface.describeTable("accounting_event_outbox");
    const addIfMissing = async (table, desc, col, spec) => {
      if (!desc[col]) await queryInterface.addColumn(table, col, spec);
    };
    await addIfMissing("accounting_event_outbox", outboxDesc, "attempts", { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 });
    await addIfMissing("accounting_event_outbox", outboxDesc, "max_attempts", { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 5 });
    await addIfMissing("accounting_event_outbox", outboxDesc, "next_retry_at", dtNull());
    await addIfMissing("accounting_event_outbox", outboxDesc, "locked_by", { type: Sequelize.STRING(80), allowNull: true });
    await addIfMissing("accounting_event_outbox", outboxDesc, "locked_at", dtNull());
    await addIfMissing("accounting_event_outbox", outboxDesc, "last_error", { type: Sequelize.TEXT, allowNull: true });
    await addIfMissing("accounting_event_outbox", outboxDesc, "journal_id", { type: Sequelize.CHAR(36), allowNull: true });
    await addIfMissing("accounting_event_outbox", outboxDesc, "processed_at", dtNull());

    // Additive retry columns on existing notifications table
    const notifDesc = await queryInterface.describeTable("notifications");
    await addIfMissing("notifications", notifDesc, "attempts", { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 });
    await addIfMissing("notifications", notifDesc, "max_attempts", { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 3 });
    await addIfMissing("notifications", notifDesc, "next_retry_at", dtNull());
    await addIfMissing("notifications", notifDesc, "last_error", { type: Sequelize.TEXT, allowNull: true });
    await addIfMissing("notifications", notifDesc, "processed_at", dtNull());

    // 1. financial_years
    await queryInterface.createTable("financial_years", {
      id: pk(),
      code: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      label: { type: Sequelize.STRING(80), allowNull: false },
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      end_date: { type: Sequelize.DATEONLY, allowNull: false },
      status: { type: Sequelize.ENUM("open", "closed", "locked"), allowNull: false, defaultValue: "open" },
      closed_by: fk("users", "SET NULL", true),
      closed_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 2. accounting_periods
    await queryInterface.createTable("accounting_periods", {
      id: pk(),
      financial_year_id: fk("financial_years", "RESTRICT", false),
      code: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      label: { type: Sequelize.STRING(80), allowNull: false },
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      end_date: { type: Sequelize.DATEONLY, allowNull: false },
      status: { type: Sequelize.ENUM("open", "locked", "closed"), allowNull: false, defaultValue: "open" },
      locked_by: fk("users", "SET NULL", true),
      locked_at: dtNull(),
      reopened_by: fk("users", "SET NULL", true),
      reopened_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 3. chart_of_accounts
    await queryInterface.createTable("chart_of_accounts", {
      id: pk(),
      account_code: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      account_type: {
        type: Sequelize.ENUM("asset", "liability", "equity", "revenue", "cogs", "expense", "other_income", "other_expense"),
        allowNull: false,
      },
      normal_balance: { type: Sequelize.ENUM("debit", "credit"), allowNull: false },
      parent_id: fk("chart_of_accounts", "RESTRICT", true),
      system_key: { type: Sequelize.STRING(60), allowNull: true, unique: true },
      is_system: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_control: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 4. journal_entries (immutable once posted)
    await queryInterface.createTable("journal_entries", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      voucher_type: {
        type: Sequelize.ENUM("journal", "receipt", "payment", "contra", "adjustment", "opening", "reversal", "credit_note", "debit_note"),
        allowNull: false,
        defaultValue: "journal",
      },
      transaction_date: { type: Sequelize.DATEONLY, allowNull: false },
      posting_date: { type: Sequelize.DATEONLY, allowNull: false },
      period_id: fk("accounting_periods", "RESTRICT", true),
      source_module: { type: Sequelize.STRING(50), allowNull: false, defaultValue: "manual" },
      source_id: { type: Sequelize.STRING(100), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: false },
      total_debit_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      total_credit_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("draft", "posted", "reversed"), allowNull: false, defaultValue: "posted" },
      reversal_of_id: fk("journal_entries", "RESTRICT", true),
      created_by: fk("users", "SET NULL", true),
      approved_by: fk("users", "SET NULL", true),
      posted_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("journal_entries", ["transaction_date"], { name: "idx_je_txn_date" });
    await queryInterface.addIndex("journal_entries", ["source_module", "source_id"], { name: "idx_je_source" });

    // 5. journal_lines
    await queryInterface.createTable("journal_lines", {
      id: pk(),
      journal_id: fk("journal_entries", "RESTRICT", false),
      account_id: fk("chart_of_accounts", "RESTRICT", false),
      debit_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      credit_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      party_type: { type: Sequelize.ENUM("customer", "supplier", "staff", "other"), allowNull: true },
      party_id: { type: Sequelize.CHAR(36), allowNull: true },
      tax_code: { type: Sequelize.STRING(30), allowNull: true },
      description: { type: Sequelize.STRING(255), allowNull: true },
      created_at: dt(),
    }, T);
    await queryInterface.addIndex("journal_lines", ["account_id"], { name: "idx_jl_account" });
    await queryInterface.addIndex("journal_lines", ["journal_id"], { name: "idx_jl_journal" });

    // 6. accounting_outbox_attempts
    await queryInterface.createTable("accounting_outbox_attempts", {
      id: pk(),
      outbox_id: fk("accounting_event_outbox", "CASCADE", false),
      attempt_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      worker_id: { type: Sequelize.STRING(80), allowNull: false },
      status: { type: Sequelize.ENUM("posted", "failed", "dead_letter"), allowNull: false },
      journal_id: fk("journal_entries", "SET NULL", true),
      error_message: { type: Sequelize.TEXT, allowNull: true },
      attempted_at: dt(),
    }, T);

    // 7. cash_bank_accounts
    await queryInterface.createTable("cash_bank_accounts", {
      id: pk(),
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      account_kind: { type: Sequelize.ENUM("cash", "bank", "upi_clearing", "card_clearing", "gateway_clearing"), allowNull: false },
      coa_account_id: fk("chart_of_accounts", "RESTRICT", false),
      bank_name: { type: Sequelize.STRING(120), allowNull: true },
      account_number_masked: { type: Sequelize.STRING(40), allowNull: true },
      ifsc_code: { type: Sequelize.STRING(20), allowNull: true },
      allow_overdraft: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      opening_balance_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      current_balance_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 8. cash_bank_transactions
    await queryInterface.createTable("cash_bank_transactions", {
      id: pk(),
      account_id: fk("cash_bank_accounts", "RESTRICT", false),
      txn_type: { type: Sequelize.ENUM("opening", "receipt", "payment", "transfer_in", "transfer_out", "expense", "income", "refund", "adjustment", "bank_charge", "interest"), allowNull: false },
      direction: { type: Sequelize.ENUM("in", "out"), allowNull: false },
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      balance_after_paise: { type: Sequelize.BIGINT, allowNull: false },
      journal_id: fk("journal_entries", "RESTRICT", true),
      reference: { type: Sequelize.STRING(80), allowNull: true },
      txn_date: { type: Sequelize.DATEONLY, allowNull: false },
      reconciled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      description: { type: Sequelize.STRING(255), allowNull: true },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
    }, T);
    await queryInterface.addIndex("cash_bank_transactions", ["account_id", "txn_date"], { name: "idx_cbt_acc_date" });

    // 9. expense_categories
    await queryInterface.createTable("expense_categories", {
      id: pk(),
      code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      parent_id: fk("expense_categories", "RESTRICT", true),
      coa_account_id: fk("chart_of_accounts", "RESTRICT", false),
      status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 10. expenses
    await queryInterface.createTable("expenses", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      category_id: fk("expense_categories", "RESTRICT", false),
      payment_account_id: fk("cash_bank_accounts", "RESTRICT", false),
      vendor_name: { type: Sequelize.STRING(150), allowNull: true },
      expense_date: { type: Sequelize.DATEONLY, allowNull: false },
      taxable_paise: { type: Sequelize.BIGINT, allowNull: false },
      gst_rate_bps: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      gst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      total_paise: { type: Sequelize.BIGINT, allowNull: false },
      is_inter_state: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      invoice_ref: { type: Sequelize.STRING(80), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: false },
      is_recurring: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      recurrence_rule: { type: Sequelize.STRING(60), allowNull: true },
      journal_id: fk("journal_entries", "RESTRICT", true),
      reversal_journal_id: fk("journal_entries", "RESTRICT", true),
      status: { type: Sequelize.ENUM("draft", "approved", "posted", "reversed"), allowNull: false, defaultValue: "posted" },
      created_by: fk("users", "SET NULL", true),
      approved_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 11. other_incomes
    await queryInterface.createTable("other_incomes", {
      id: pk(),
      reference: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      income_type: { type: Sequelize.ENUM("installation", "service", "repair", "delivery", "interest", "other"), allowNull: false, defaultValue: "service" },
      payment_account_id: fk("cash_bank_accounts", "RESTRICT", false),
      income_date: { type: Sequelize.DATEONLY, allowNull: false },
      taxable_paise: { type: Sequelize.BIGINT, allowNull: false },
      gst_rate_bps: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      gst_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      total_paise: { type: Sequelize.BIGINT, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      journal_id: fk("journal_entries", "RESTRICT", true),
      status: { type: Sequelize.ENUM("posted", "reversed"), allowNull: false, defaultValue: "posted" },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 12. party_ledger_entries (unified AR/AP subledger)
    await queryInterface.createTable("party_ledger_entries", {
      id: pk(),
      party_type: { type: Sequelize.ENUM("customer", "supplier"), allowNull: false },
      party_id: { type: Sequelize.CHAR(36), allowNull: false },
      entry_type: { type: Sequelize.ENUM("invoice", "payment", "advance", "credit_note", "debit_note", "refund", "reversal"), allowNull: false },
      reference: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      doc_date: { type: Sequelize.DATEONLY, allowNull: false },
      due_date: { type: Sequelize.DATEONLY, allowNull: true },
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      allocated_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      outstanding_paise: { type: Sequelize.BIGINT, allowNull: false },
      journal_id: fk("journal_entries", "RESTRICT", true),
      source_module: { type: Sequelize.STRING(50), allowNull: true },
      source_id: { type: Sequelize.STRING(100), allowNull: true },
      status: { type: Sequelize.ENUM("open", "partial", "settled", "reversed"), allowNull: false, defaultValue: "open" },
      created_at: dt(),
      updated_at: dt(),
    }, T);
    await queryInterface.addIndex("party_ledger_entries", ["party_type", "party_id", "status"], { name: "idx_ple_party" });

    // 13. payment_allocations
    await queryInterface.createTable("payment_allocations", {
      id: pk(),
      source_entry_id: fk("party_ledger_entries", "RESTRICT", false),
      target_entry_id: fk("party_ledger_entries", "RESTRICT", false),
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
    }, T);

    // 14. bank_reconciliation_periods
    await queryInterface.createTable("bank_reconciliation_periods", {
      id: pk(),
      cash_bank_account_id: fk("cash_bank_accounts", "RESTRICT", false),
      period_start: { type: Sequelize.DATEONLY, allowNull: false },
      period_end: { type: Sequelize.DATEONLY, allowNull: false },
      opening_balance_paise: { type: Sequelize.BIGINT, allowNull: false },
      closing_statement_paise: { type: Sequelize.BIGINT, allowNull: false },
      status: { type: Sequelize.ENUM("open", "reconciled", "locked"), allowNull: false, defaultValue: "open" },
      reconciled_by: fk("users", "SET NULL", true),
      reconciled_at: dtNull(),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 15. bank_statement_lines
    await queryInterface.createTable("bank_statement_lines", {
      id: pk(),
      recon_period_id: fk("bank_reconciliation_periods", "CASCADE", false),
      external_ref: { type: Sequelize.STRING(120), allowNull: true, unique: true },
      txn_date: { type: Sequelize.DATEONLY, allowNull: false },
      description: { type: Sequelize.STRING(255), allowNull: false },
      direction: { type: Sequelize.ENUM("in", "out"), allowNull: false },
      amount_paise: { type: Sequelize.BIGINT, allowNull: false },
      match_status: { type: Sequelize.ENUM("unmatched", "matched", "adjusted"), allowNull: false, defaultValue: "unmatched" },
      matched_txn_id: fk("cash_bank_transactions", "SET NULL", true),
      journal_id: fk("journal_entries", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 16. hsn_sac_codes
    await queryInterface.createTable("hsn_sac_codes", {
      id: pk(),
      code: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      kind: { type: Sequelize.ENUM("HSN", "SAC"), allowNull: false, defaultValue: "HSN" },
      description: { type: Sequelize.STRING(255), allowNull: false },
      gst_rate_bps: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true }, // NULL until owner/CA approved
      approved_by: fk("users", "SET NULL", true),
      status: { type: Sequelize.ENUM("active", "inactive"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 17. warranty_records
    await queryInterface.createTable("warranty_records", {
      id: pk(),
      warranty_number: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      order_id: fk("orders", "SET NULL", true),
      product_id: fk("products", "RESTRICT", false),
      serial_id: fk("inventory_serials", "SET NULL", true),
      customer_id: fk("customers", "SET NULL", true),
      warranty_type: { type: Sequelize.ENUM("manufacturer", "seller", "extended"), allowNull: false, defaultValue: "manufacturer" },
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      expiry_date: { type: Sequelize.DATEONLY, allowNull: false },
      policy_notes: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM("active", "expired", "void", "claimed"), allowNull: false, defaultValue: "active" },
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 18. warranty_claims
    await queryInterface.createTable("warranty_claims", {
      id: pk(),
      claim_number: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      warranty_id: fk("warranty_records", "RESTRICT", false),
      customer_id: fk("customers", "SET NULL", true),
      issue_summary: { type: Sequelize.TEXT, allowNull: false },
      resolution_type: { type: Sequelize.ENUM("pending", "repair", "replacement", "refund", "rejected"), allowNull: false, defaultValue: "pending" },
      replacement_serial_id: fk("inventory_serials", "SET NULL", true),
      inspection_notes: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.ENUM("submitted", "under_review", "approved", "in_repair", "replaced", "completed", "rejected"), allowNull: false, defaultValue: "submitted" },
      approved_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 19. service_tickets
    await queryInterface.createTable("service_tickets", {
      id: pk(),
      ticket_number: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      customer_id: fk("customers", "SET NULL", true),
      warranty_claim_id: fk("warranty_claims", "SET NULL", true),
      category: { type: Sequelize.STRING(60), allowNull: false, defaultValue: "general" },
      subject: { type: Sequelize.STRING(180), allowNull: false },
      priority: { type: Sequelize.ENUM("low", "normal", "high", "urgent"), allowNull: false, defaultValue: "normal" },
      status: { type: Sequelize.ENUM("open", "in_progress", "awaiting_customer", "resolved", "closed"), allowNull: false, defaultValue: "open" },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_by: fk("users", "SET NULL", true),
      created_at: dt(),
      updated_at: dt(),
    }, T);

    // 20. notification_attempts
    await queryInterface.createTable("notification_attempts", {
      id: pk(),
      notification_id: fk("notifications", "CASCADE", false),
      attempt_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      status: { type: Sequelize.ENUM("queued", "delivered", "disabled_provider", "failed"), allowNull: false },
      error_message: { type: Sequelize.TEXT, allowNull: true },
      attempted_at: dt(),
    }, T);

    // 21. worker_runs
    await queryInterface.createTable("worker_runs", {
      id: pk(),
      worker_name: { type: Sequelize.STRING(60), allowNull: false },
      run_id: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      status: { type: Sequelize.ENUM("running", "completed", "failed"), allowNull: false, defaultValue: "running" },
      processed_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      failed_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      details_json: { type: Sequelize.JSON, allowNull: true },
      started_at: dt(),
      finished_at: dtNull(),
    }, T);

    // 22. accounting_config (singleton owner/CA policy table)
    await queryInterface.createTable("accounting_config", {
      id: pk(),
      config_key: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      config_value_json: { type: Sequelize.JSON, allowNull: false },
      approved_by: fk("users", "SET NULL", true),
      approved_at: dtNull(),
      updated_at: dt(),
    }, T);
  },

  async down() {
    throw new Error("Destructive down() migration is prohibited by Neha Enterprises database safety policy. Restore from verified backup if rollback is required.");
  },
};
