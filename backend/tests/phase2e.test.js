process.env.NODE_ENV = "test";
const request = require("supertest");
const { createApp } = require("../src/app");
const { sequelize, closeDatabase } = require("../src/config/database");
const { User, StaffProfile, Role, UserRole, AuthSession, AuditLog } = require("../src/models");
const { Category, Product } = require("../src/models/catalogue");
const { newId } = require("../src/utils/crypto");
const { hashPassword } = require("../src/utils/password");
const { getSystemAccountId } = require("../src/services/accountingService");

const TAG = `p2e_${Date.now()}`;

describe("Neha Enterprises Phase 2E Accounting, Finance, AR/AP, GST, Outbox, Expiry, Warranty & Recon", () => {
  const app = createApp();
  const createdUsers = [];
  let ownerAgent, ownerCsrf, salesAgent, cashId, bankId, expCatId, jeToReverseId, expId, periodId, fyId;
  let custEntryInv, custEntryPay, bankTxnId, catId, prodId, locId, whId, resvId;

  async function createStaff(roleSlug) {
    const id = newId();
    const email = `${TAG}_${roleSlug}@example.invalid`;
    const pwd = `Pass2E_${roleSlug}1`;
    await User.create({ id, fullName: `QA ${roleSlug}`, email, passwordHash: await hashPassword(pwd), userType: "staff", status: "active" });
    await StaffProfile.create({ id: newId(), userId: id, employeeCode: `2E-${TAG.slice(-5)}-${roleSlug}`.slice(0, 40), status: "active" });
    const role = await Role.findOne({ where: { slug: roleSlug } });
    await UserRole.create({ id: newId(), userId: id, roleId: role.id, status: "active" });
    createdUsers.push(id);
    const agent = request.agent(app);
    const r = await agent.post("/api/v1/admin/auth/login").send({ identifier: email, password: pwd });
    return { agent, csrf: r.body.data.session.csrfToken, userId: id };
  }

  beforeAll(async () => {
    const o = await createStaff("super-admin");
    ownerAgent = o.agent; ownerCsrf = o.csrf;
    const s = await createStaff("sales");
    salesAgent = s.agent;

    // Clean slate for financial ledger tables ONLY inside isolated neha_enterprises_test
    const [jCheck] = await sequelize.query("SELECT COUNT(*) AS cnt FROM journal_entries");
    if (Number(jCheck[0].cnt) !== 0) {
      throw new Error("Expected clean test journal_entries table before isolated Section 29 scenario.");
    }
  });

  afterAll(async () => {
    // Clean up test fixtures strictly in FK-safe order inside test DB only
    const del = (sql, replacements) => sequelize.query(sql, { replacements }).catch(() => {});
    await del("DELETE FROM payment_allocations");
    await del("DELETE FROM party_ledger_entries");
    await del("DELETE FROM bank_statement_lines");
    await del("DELETE FROM bank_reconciliation_periods");
    await del("DELETE FROM cash_bank_transactions");
    await del("DELETE FROM expenses");
    await del("DELETE FROM expense_categories WHERE code LIKE ?", [`${TAG.toUpperCase()}%`]);
    await del("DELETE FROM cash_bank_accounts WHERE code LIKE ?", [`${TAG.toUpperCase()}%`]);
    await del("DELETE FROM accounting_outbox_attempts");
    await del("DELETE FROM accounting_event_outbox WHERE event_key LIKE ?", [`${TAG}%`]);
    await del("DELETE FROM journal_lines");
    await del("UPDATE journal_entries SET reversal_of_id = NULL");
    await del("DELETE FROM journal_entries");
    await del("DELETE FROM accounting_periods WHERE code LIKE ?", [`${TAG}%`]);
    await del("DELETE FROM financial_years WHERE code LIKE ?", [`${TAG}%`]);
    await del("DELETE FROM warranty_claims");
    await del("DELETE FROM warranty_records");
    await del("DELETE FROM notification_attempts");
    await del("DELETE FROM notifications WHERE event_key LIKE ?", [`${TAG}%`]);
    await del("DELETE FROM worker_runs WHERE details_json IS NOT NULL OR run_id IS NOT NULL");
    if (resvId) {
      await del("DELETE FROM stock_reservation_items WHERE reservation_id = ?", [resvId]);
      await del("DELETE FROM stock_reservations WHERE id = ?", [resvId]);
    }
    if (prodId) {
      await del("DELETE FROM stock_movements WHERE product_id = ?", [prodId]);
      await del("DELETE FROM stock_balances WHERE product_id = ?", [prodId]);
      await del("DELETE FROM products WHERE id = ?", [prodId]);
    }
    if (catId) await del("DELETE FROM categories WHERE id = ?", [catId]);
    if (whId) await del("DELETE FROM warehouses WHERE id = ?", [whId]);
    if (locId) await del("DELETE FROM locations WHERE id = ?", [locId]);

    for (const uid of createdUsers) {
      await AuthSession.destroy({ where: { userId: uid } });
      await AuditLog.destroy({ where: { actorUserId: uid } });
      await UserRole.destroy({ where: { userId: uid } });
      await StaffProfile.destroy({ where: { userId: uid } });
      await User.destroy({ where: { id: uid } });
    }
    await closeDatabase();
  });

  test("1. Initializes hierarchical Chart of Accounts (zero opening balances) & enforces RBAC", async () => {
    const deny = await salesAgent.get("/api/v1/admin/finance/trial-balance");
    expect(deny.status).toBe(403);

    const init = await ownerAgent.post("/api/v1/admin/finance/accounts/init").set("X-CSRF-Token", ownerCsrf);
    expect(init.status).toBe(200);
    expect(init.body.data.accounts.length).toBeGreaterThanOrEqual(40);
  });

  test("2. Rejects unbalanced journals cleanly", async () => {
    const res = await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `UNBAL-${TAG}`,
      transactionDate: "2026-12-10",
      description: "Must fail",
      lines: [
        { systemKey: "CASH_IN_HAND", debitPaise: 10000 },
        { systemKey: "OWNER_CAPITAL", creditPaise: 9000 },
      ],
    });
    expect(res.status).toBe(400);
  });

  test("3. Executes exact Section 29 business scenario & reconciles TB, P&L, BS, Cash & GST", async () => {
    // 3a. Opening Cash: ₹1,00,000 (10,000,000 paise)
    const cash = await ownerAgent.post("/api/v1/admin/finance/cash-bank").set("X-CSRF-Token", ownerCsrf).send({
      code: `${TAG.toUpperCase()}-CASH`,
      name: "Main Cash",
      accountKind: "cash",
      openingBalancePaise: 10000000,
      openingDate: "2026-12-01",
    });
    expect(cash.status).toBe(201);
    cashId = cash.body.data.account.id;

    // 3b. Bank account (zero opening)
    const bank = await ownerAgent.post("/api/v1/admin/finance/cash-bank").set("X-CSRF-Token", ownerCsrf).send({
      code: `${TAG.toUpperCase()}-BANK`,
      name: "Operating Bank",
      accountKind: "bank",
      openingBalancePaise: 0,
    });
    expect(bank.status).toBe(201);
    bankId = bank.body.data.account.id;

    // 3c. Purchase 10 units @ ₹10,000 excl 18% GST = ₹1,18,000 (Dr Inv 1,00,000 + Dr In CGST 9,000 + Dr In SGST 9,000 / Cr AP 1,18,000)
    const pur = await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `PUR-${TAG}`,
      idempotencyKey: `pur:${TAG}`,
      voucherType: "journal",
      transactionDate: "2026-12-02",
      description: "Purchase 10 units @ 10,000 + 18% GST",
      lines: [
        { systemKey: "INVENTORY", debitPaise: 10000000 },
        { systemKey: "INPUT_CGST", debitPaise: 900000 },
        { systemKey: "INPUT_SGST", debitPaise: 900000 },
        { systemKey: "ACCOUNTS_PAYABLE", creditPaise: 11800000 },
      ],
    });
    expect(pur.status).toBe(201);

    // Duplicate idempotency must NOT double-post!
    const dup = await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `PUR-DUP-${TAG}`,
      idempotencyKey: `pur:${TAG}`,
      transactionDate: "2026-12-02",
      description: "Duplicate attempt",
      lines: [
        { systemKey: "INVENTORY", debitPaise: 10000000 },
        { systemKey: "ACCOUNTS_PAYABLE", creditPaise: 10000000 },
      ],
    });
    expect(dup.status).toBe(200);
    expect(dup.body.data.journal.duplicate).toBe(true);

    // 3d. Supplier payment ₹50,000 (Cash -> AP; Outstanding = ₹68,000)
    await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `SUP-PAY-${TAG}`,
      voucherType: "payment",
      transactionDate: "2026-12-03",
      description: "Supplier partial payment ₹50,000",
      lines: [
        { systemKey: "ACCOUNTS_PAYABLE", debitPaise: 5000000 },
        { systemKey: "CASH_IN_HAND", creditPaise: 5000000 },
      ],
    });

    // 3e. Sell 4 units @ ₹15,000 excl 18% GST = ₹70,800 (Dr AR 70,800 / Cr Sales 60,000 + Cr Out CGST 5,400 + Cr Out SGST 5,400)
    await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `SAL-${TAG}`,
      transactionDate: "2026-12-04",
      description: "Sale 4 units @ 15,000 + 18% GST",
      lines: [
        { systemKey: "ACCOUNTS_RECEIVABLE", debitPaise: 7080000 },
        { systemKey: "SALES_REVENUE", creditPaise: 6000000 },
        { systemKey: "OUTPUT_CGST", creditPaise: 540000 },
        { systemKey: "OUTPUT_SGST", creditPaise: 540000 },
      ],
    });

    // 3f. COGS 4 units @ ₹10,000 = ₹40,000 (Remaining 6 units = ₹60,000)
    await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `COGS-${TAG}`,
      transactionDate: "2026-12-04",
      description: "COGS for 4 sold units",
      lines: [
        { systemKey: "COGS", debitPaise: 4000000 },
        { systemKey: "INVENTORY", creditPaise: 4000000 },
      ],
    });

    // 3g. Customer payment ₹40,000 (Outstanding = ₹30,800)
    await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `CUST-PAY-${TAG}`,
      voucherType: "receipt",
      transactionDate: "2026-12-05",
      description: "Customer partial payment ₹40,000",
      lines: [
        { systemKey: "CASH_IN_HAND", debitPaise: 4000000 },
        { systemKey: "ACCOUNTS_RECEIVABLE", creditPaise: 4000000 },
      ],
    });

    // 3h. Operating expense ₹5,000 (no GST)
    const expCat = await ownerAgent.post("/api/v1/admin/finance/expense-categories").set("X-CSRF-Token", ownerCsrf).send({ code: `${TAG.toUpperCase()}-OPEX`, name: "Office Misc" });
    expCatId = expCat.body.data.category.id;
    const exp = await ownerAgent.post("/api/v1/admin/finance/expenses").set("X-CSRF-Token", ownerCsrf).send({
      reference: `EXP-${TAG}`,
      categoryId: expCatId,
      paymentAccountId: cashId,
      expenseDate: "2026-12-06",
      taxablePaise: 500000,
      gstRateBps: 0,
      description: "Test operating expense ₹5,000",
    });
    expect(exp.status).toBe(201);
    expId = exp.body.data.expense.id;

    // VERIFY EXACT MATHEMATICAL TOTALS
    const tb = await ownerAgent.get("/api/v1/admin/finance/trial-balance");
    expect(tb.status).toBe(200);
    expect(tb.body.data.balanced).toBe(true);
    expect(tb.body.data.differencePaise).toBe(0);

    const pnl = await ownerAgent.get("/api/v1/admin/finance/profit-loss");
    expect(pnl.body.data.netSalesPaise).toBe(6000000);         // ₹60,000
    expect(pnl.body.data.cogsPaise).toBe(4000000);             // ₹40,000
    expect(pnl.body.data.grossProfitPaise).toBe(2000000);      // ₹20,000
    expect(pnl.body.data.operatingExpensesPaise).toBe(500000); // ₹5,000
    expect(pnl.body.data.netProfitPaise).toBe(1500000);        // ₹15,000 EXACT!

    const bs = await ownerAgent.get("/api/v1/admin/finance/balance-sheet");
    expect(bs.body.data.balanced).toBe(true);
    expect(bs.body.data.differencePaise).toBe(0);
    expect(bs.body.data.currentPeriodProfitPaise).toBe(1500000);

    const gst = await ownerAgent.get("/api/v1/admin/finance/gst-summary");
    expect(gst.body.data.inputGst.totalPaise).toBe(1800000);   // ₹18,000
    expect(gst.body.data.outputGst.totalPaise).toBe(1080000);  // ₹10,800
    expect(gst.body.data.netPayablePaise).toBe(-720000);       // ₹7,200 credit!

    // CSV export works & carries header
    const csv = await ownerAgent.get("/api/v1/admin/finance/trial-balance?format=csv");
    expect(csv.status).toBe(200);
    expect(csv.text).toContain("account_code,name,account_type,debit_paise,credit_paise");
  });

  test("4. Reversal voucher, contra transfer, negative cash guard & locked period enforcement", async () => {
    // Contra transfer ₹10,000 Cash -> Bank
    const tr = await ownerAgent.post("/api/v1/admin/finance/cash-bank/transfer").set("X-CSRF-Token", ownerCsrf).send({
      fromAccountId: cashId,
      toAccountId: bankId,
      amountPaise: 1000000,
      reference: `CON-${TAG}`,
    });
    expect(tr.status).toBe(201);
    jeToReverseId = tr.body.data.journal.id;

    // Overdraft / negative balance blocked
    const bad = await ownerAgent.post("/api/v1/admin/finance/cash-bank/transfer").set("X-CSRF-Token", ownerCsrf).send({
      fromAccountId: bankId,
      toAccountId: cashId,
      amountPaise: 999999999,
      reference: `CON-BAD-${TAG}`,
    });
    expect(bad.status).toBe(409);

    // Reverse contra journal
    const rev = await ownerAgent.post(`/api/v1/admin/finance/journals/${jeToReverseId}/reverse`).set("X-CSRF-Token", ownerCsrf).send({ reason: "Test reversal" });
    expect(rev.status).toBe(201);

    // Financial year + locked period blocks backdated posting
    const fy = await ownerAgent.post("/api/v1/admin/finance/financial-years").set("X-CSRF-Token", ownerCsrf).send({
      code: `${TAG}-FY`,
      label: "FY 2025-26",
      startDate: "2025-04-01",
      endDate: "2026-03-31",
      periods: [{ code: `${TAG}-P1`, label: "Apr 2025", startDate: "2025-04-01", endDate: "2025-04-30" }],
    });
    fyId = fy.body.data.financialYear.id;
    const [[pRow]] = await sequelize.query("SELECT id FROM accounting_periods WHERE code = ?", { replacements: [`${TAG}-P1`] });
    periodId = pRow.id;
    await ownerAgent.patch(`/api/v1/admin/finance/periods/${periodId}/status`).set("X-CSRF-Token", ownerCsrf).send({ status: "locked" });

    const backdated = await ownerAgent.post("/api/v1/admin/finance/journals").set("X-CSRF-Token", ownerCsrf).send({
      reference: `LOCK-${TAG}`,
      transactionDate: "2025-04-15",
      description: "Must fail in locked period",
      lines: [
        { systemKey: "CASH_IN_HAND", debitPaise: 1000 },
        { systemKey: "OWNER_CAPITAL", creditPaise: 1000 },
      ],
    });
    expect(backdated.status).toBe(409);
  });

  test("5. AR/AP partial payment allocation & excess guard + Bank Reconciliation match", async () => {
    const pid = newId();
    custEntryInv = newId();
    custEntryPay = newId();
    await sequelize.query(
      `INSERT INTO party_ledger_entries (id, party_type, party_id, entry_type, reference, doc_date, due_date, amount_paise, allocated_paise, outstanding_paise, status, created_at, updated_at)
       VALUES (?, 'customer', ?, 'invoice', ?, '2026-12-01', '2026-12-15', 7080000, 0, 7080000, 'open', NOW(3), NOW(3)),
              (?, 'customer', ?, 'payment', ?, '2026-12-02', NULL, 4000000, 0, 4000000, 'open', NOW(3), NOW(3))`,
      { replacements: [custEntryInv, pid, `INV-${TAG}`, custEntryPay, pid, `RCPT-${TAG}`] }
    );

    const alloc = await ownerAgent.post("/api/v1/admin/finance/party-ledger/allocate").set("X-CSRF-Token", ownerCsrf).send({
      sourceEntryId: custEntryPay,
      targetEntryId: custEntryInv,
      amountPaise: 4000000,
    });
    expect(alloc.status).toBe(201);
    expect(alloc.body.data.target.outstandingPaise).toBe(3080000);

    const excess = await ownerAgent.post("/api/v1/admin/finance/party-ledger/allocate").set("X-CSRF-Token", ownerCsrf).send({
      sourceEntryId: custEntryPay,
      targetEntryId: custEntryInv,
      amountPaise: 1000,
    });
    expect(excess.status).toBe(409);

    // Bank Reconciliation match
    const [[txn]] = await sequelize.query("SELECT id, amount_paise, direction FROM cash_bank_transactions WHERE account_id = ? LIMIT 1", { replacements: [bankId] });
    bankTxnId = txn.id;
    const recon = await ownerAgent.post("/api/v1/admin/finance/bank-recon").set("X-CSRF-Token", ownerCsrf).send({
      cashBankAccountId: bankId,
      periodStart: "2026-12-01",
      periodEnd: "2026-12-31",
      openingBalancePaise: 0,
      closingStatementPaise: 1000000,
      lines: [{ externalRef: `STMT-${TAG}`, txnDate: "2026-12-28", description: "Cash deposit", direction: txn.direction, amountPaise: Number(txn.amount_paise) }],
    });
    expect(recon.status).toBe(201);
    const match = await ownerAgent.post(`/api/v1/admin/finance/bank-recon/lines/${recon.body.data.lines[0].id}/match`).set("X-CSRF-Token", ownerCsrf).send({ cashBankTxnId: bankTxnId });
    expect(match.status).toBe(200);
  });

  test("6. Outbox worker, Reservation expiry worker, Notification worker & Warranty claims", async () => {
    // 6a. Accounting outbox worker: one valid POS sale + one simulated failure
    const okEvtId = newId();
    const failEvtId = newId();
    await sequelize.query(
      `INSERT INTO accounting_event_outbox (id, event_key, event_type, entity_type, entity_id, payload_json, status, created_at, updated_at)
       VALUES (?, ?, 'pos.sale_completed', 'order', 'POS-1', ?, 'pending', NOW(3), NOW(3)),
              (?, ?, 'manual.test_fail', 'test', 'FAIL-1', '{}', 'pending', NOW(3), NOW(3))`,
      { replacements: [okEvtId, `${TAG}-ok`, JSON.stringify({ taxablePaise: 100000, cgstPaise: 9000, sgstPaise: 9000, totalPaise: 118000, paymentMode: "cash" }), failEvtId, `${TAG}-fail`] }
    );
    const obxRun = await ownerAgent.post("/api/v1/admin/finance/outbox/run").set("X-CSRF-Token", ownerCsrf).send({ eventIds: [okEvtId, failEvtId] });
    expect(obxRun.status).toBe(200);
    expect(obxRun.body.data.result.processed).toBe(1);
    expect(obxRun.body.data.result.failed).toBe(1);

    // 6b. Notification worker: external email stays disabled_provider, in_app becomes delivered
    await sequelize.query(
      `INSERT INTO notifications (id, event_key, channel, template_key, title, delivery_status, status, created_at, updated_at)
       VALUES (?, ?, 'in_app', 't', 'In-app test', 'queued', 'active', NOW(3), NOW(3)),
              (?, ?, 'email', 't', 'Email test', 'queued', 'active', NOW(3), NOW(3))`,
      { replacements: [newId(), `${TAG}-n1`, newId(), `${TAG}-n2`] }
    );
    const nRun = await ownerAgent.post("/api/v1/admin/workers/notifications/run").set("X-CSRF-Token", ownerCsrf);
    expect(nRun.status).toBe(200);
    expect(nRun.body.data.result.processed).toBe(1);
    expect(nRun.body.data.result.disabledSkipped).toBe(1);

    // 6c. Reservation expiry worker releases expired unconfirmed reservation safely
    const loc = await ownerAgent.post("/api/v1/admin/locations").set("X-CSRF-Token", ownerCsrf).send({ code: `L2E-${TAG.slice(-5)}`, name: "2E Loc", locationType: "warehouse" });
    locId = loc.body.data.location.id;
    const wh = await ownerAgent.post("/api/v1/admin/warehouses").set("X-CSRF-Token", ownerCsrf).send({ code: `W2E-${TAG.slice(-5)}`, name: "2E WH", locationId: locId });
    whId = wh.body.data.warehouse.id;
    const cat = await Category.create({ id: newId(), name: `Cat ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-c`, status: "active" });
    catId = cat.id;
    const prod = await Product.create({ id: newId(), sku: `SKU-${TAG}`, title: `Item ${TAG}`, slug: `${TAG.replace(/_/g, "-")}-i`, categoryId: catId, status: "active" });
    prodId = prod.id;
    const op = await ownerAgent.post("/api/v1/admin/inventory/opening-stock").set("X-CSRF-Token", ownerCsrf).send({ idempotencyKey: `op2e:${TAG}`, warehouseId: whId, productId: prodId, quantity: 5, unitCostPaise: 10000 });
    expect(op.status).toBe(201);
    const rsv = await ownerAgent.post("/api/v1/admin/inventory/reservations").set("X-CSRF-Token", ownerCsrf).send({ idempotencyKey: `rsv2e:${TAG}`, items: [{ warehouseId: whId, productId: prodId, quantity: 2 }], expiresMinutes: 5 });
    expect(rsv.status).toBe(201);
    resvId = rsv.body.data.reservation.id;
    await sequelize.query("UPDATE stock_reservations SET expires_at = DATE_SUB(NOW(3), INTERVAL 10 MINUTE) WHERE id = ?", { replacements: [resvId] });
    const expRun = await ownerAgent.post("/api/v1/admin/workers/reservation-expiry/run").set("X-CSRF-Token", ownerCsrf);
    expect(expRun.status).toBe(200);
    expect(expRun.body.data.result.processed).toBe(1);

    // 6d. Warranty registration + claim lifecycle
    const wr = await ownerAgent.post("/api/v1/admin/warranties").set("X-CSRF-Token", ownerCsrf).send({
      productId: prodId,
      warrantyType: "manufacturer",
      startDate: "2026-01-01",
      expiryDate: "2028-01-01",
    });
    expect(wr.status).toBe(201);
    const clm = await ownerAgent.post("/api/v1/admin/warranty-claims").set("X-CSRF-Token", ownerCsrf).send({
      warrantyId: wr.body.data.warranty.id,
      issueSummary: "Display flicker",
    });
    expect(clm.status).toBe(201);
    const upd = await ownerAgent.patch(`/api/v1/admin/warranty-claims/${clm.body.data.claim.id}`).set("X-CSRF-Token", ownerCsrf).send({ status: "approved", resolutionType: "repair" });
    expect(upd.status).toBe(200);

    // 6e. Centralized Reconciliation Check (note: outbox has our 1 intentional failed test fixture)
    const recon = await ownerAgent.get("/api/v1/admin/finance/reconciliation");
    expect(recon.status).toBe(200);
    const byKey = Object.fromEntries(recon.body.data.checks.map((c) => [c.key, c.ok]));
    expect(byKey.total_debit_eq_credit).toBe(true);
    expect(byKey.every_journal_balanced).toBe(true);
    expect(byKey.balance_sheet_equation).toBe(true);
    expect(byKey.no_orphaned_journal_lines).toBe(true);
    expect(byKey.no_negative_stock).toBe(true);
    expect(byKey.no_expired_active_reservations).toBe(true);
    expect(byKey.no_failed_outbox_events).toBe(false); // Honest detection of intentional test failure!
  });
});
