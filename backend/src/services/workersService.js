/**
 * Reliable Background Workers (Phase 2E):
 * 1. Accounting Event Outbox Consumer (row locking, backoff, retry limit, DLQ, idempotency)
 * 2. Stock Reservation Expiry Worker (protects confirmed/paid orders, reuses Phase 2C ledger)
 * 3. Notification Queue Worker (retries, keeps inactive external providers honest)
 */
const { withTransaction } = require("../config/database");
const { newId } = require("../utils/crypto");
const { postJournalEntry } = require("./accountingService");
const { postStockMovement } = require("./inventoryLedgerService");

function backoffSeconds(attemptNumber) {
  return Math.min(3600, Math.pow(2, Math.max(0, attemptNumber - 1)) * 30);
}

/**
 * Maps known commercial outbox events into balanced double-entry journal lines.
 * Returns null if the event requires manual/owner configuration (never silently discards).
 */
function buildJournalFromOutboxEvent(evt, payload) {
  const txnDate = (payload?.date || new Date().toISOString()).slice(0, 10);
  const type = evt.event_type;

  if (type === "pos.sale_completed" || type === "pos_sale") {
    const taxable = Math.round(Number(payload?.taxablePaise || 0));
    const cgst = Math.round(Number(payload?.cgstPaise || 0));
    const sgst = Math.round(Number(payload?.sgstPaise || 0));
    const igst = Math.round(Number(payload?.igstPaise || 0));
    const total = Math.round(Number(payload?.totalPaise ?? (taxable + cgst + sgst + igst)));
    if (total <= 0) return null;
    const payKey = payload?.paymentMode === "upi" ? "UPI_CLEARING" : payload?.paymentMode === "card" ? "CARD_CLEARING" : "CASH_IN_HAND";
    const lines = [
      { systemKey: payKey, debitPaise: total, description: `POS receipt ${evt.entity_id}` },
      { systemKey: "SALES_REVENUE", creditPaise: taxable, description: `POS sales revenue ${evt.entity_id}` },
    ];
    if (cgst > 0) lines.push({ systemKey: "OUTPUT_CGST", creditPaise: cgst });
    if (sgst > 0) lines.push({ systemKey: "OUTPUT_SGST", creditPaise: sgst });
    if (igst > 0) lines.push({ systemKey: "OUTPUT_IGST", creditPaise: igst });
    return { voucherType: "receipt", transactionDate: txnDate, description: `POS Sale ${evt.entity_id}`, lines };
  }

  if (type === "order.payment_captured" || type === "payment_captured") {
    const amt = Math.round(Number(payload?.amountPaise || 0));
    if (amt <= 0) return null;
    return {
      voucherType: "receipt",
      transactionDate: txnDate,
      description: `Online payment captured ${evt.entity_id}`,
      lines: [
        { systemKey: "GATEWAY_CLEARING", debitPaise: amt },
        { systemKey: "ACCOUNTS_RECEIVABLE", creditPaise: amt },
      ],
    };
  }

  if (type === "refund.approved" || type === "refund_issued") {
    const amt = Math.round(Number(payload?.amountPaise || 0));
    if (amt <= 0) return null;
    return {
      voucherType: "payment",
      transactionDate: txnDate,
      description: `Refund settlement ${evt.entity_id}`,
      lines: [
        { systemKey: "REFUND_LIABILITY", debitPaise: amt },
        { systemKey: "BANK_ACCOUNTS", creditPaise: amt },
      ],
    };
  }

  if (type === "return.completed" || type === "sales_return") {
    const taxable = Math.round(Number(payload?.taxablePaise || 0));
    const cgst = Math.round(Number(payload?.cgstPaise || 0));
    const sgst = Math.round(Number(payload?.sgstPaise || 0));
    const igst = Math.round(Number(payload?.igstPaise || 0));
    const total = taxable + cgst + sgst + igst;
    if (total <= 0) return null;
    const lines = [
      { systemKey: "SALES_RETURNS", debitPaise: taxable },
      { systemKey: "REFUND_LIABILITY", creditPaise: total },
    ];
    if (cgst > 0) lines.push({ systemKey: "INPUT_CGST", debitPaise: cgst });
    if (sgst > 0) lines.push({ systemKey: "INPUT_SGST", debitPaise: sgst });
    if (igst > 0) lines.push({ systemKey: "INPUT_IGST", debitPaise: igst });
    return { voucherType: "credit_note", transactionDate: txnDate, description: `Sales Return ${evt.entity_id}`, lines };
  }

  if (type === "manual.test_fail") {
    throw new Error("Simulated deterministic worker error (test fixture).");
  }

  return null;
}

async function recordWorkerRun(sequelize, workerName, fn) {
  const runId = `${workerName}-${Date.now()}-${newId().slice(0, 6)}`;
  const id = newId();
  await sequelize.query(
    "INSERT INTO worker_runs (id, worker_name, run_id, status, started_at) VALUES (?, ?, ?, 'running', NOW(3))",
    { replacements: [id, workerName, runId] }
  );
  try {
    const res = await fn(runId);
    await sequelize.query(
      "UPDATE worker_runs SET status = 'completed', processed_count = ?, failed_count = ?, details_json = ?, finished_at = NOW(3) WHERE id = ?",
      { replacements: [res.processed || 0, res.failed || 0, JSON.stringify(res), id] }
    );
    return { runId, ...res };
  } catch (err) {
    await sequelize.query(
      "UPDATE worker_runs SET status = 'failed', details_json = ?, finished_at = NOW(3) WHERE id = ?",
      { replacements: [JSON.stringify({ error: String(err.message || err) }), id] }
    );
    throw err;
  }
}

async function runAccountingOutboxWorker(sequelize, { batchSize = 25, workerId = "outbox-w1", onlyEventIds = null } = {}) {
  return recordWorkerRun(sequelize, "accounting_outbox", async () => {
    let processed = 0;
    let failed = 0;
    let deadLettered = 0;
    let skipped = 0;

    // Claim batch with SKIP LOCKED for concurrent worker safety
    const claimed = await withTransaction(async (transaction) => {
      const idFilter = Array.isArray(onlyEventIds) && onlyEventIds.length ? " AND id IN (:ids)" : "";
      const [rows] = await sequelize.query(
        `SELECT * FROM accounting_event_outbox
         WHERE status IN ('pending', 'failed')
           AND attempts < max_attempts
           AND (next_retry_at IS NULL OR next_retry_at <= NOW(3))
           ${idFilter}
         ORDER BY created_at ASC
         LIMIT :lim
         FOR UPDATE SKIP LOCKED`,
        { replacements: { lim: batchSize, ids: onlyEventIds || [] }, transaction }
      );
      for (const r of rows) {
        await sequelize.query(
          "UPDATE accounting_event_outbox SET status = 'processing', locked_by = ?, locked_at = NOW(3), updated_at = NOW(3) WHERE id = ?",
          { replacements: [workerId, r.id], transaction }
        );
      }
      return rows;
    });

    for (const evt of claimed) {
      const attemptNo = Number(evt.attempts || 0) + 1;
      try {
        const payload = typeof evt.payload_json === "string" ? JSON.parse(evt.payload_json || "{}") : (evt.payload_json || {});
        const mapped = buildJournalFromOutboxEvent(evt, payload);

        if (!mapped) {
          // Requires explicit mapping/owner config — keep pending/awaiting instead of discarding
          await sequelize.query(
            "UPDATE accounting_event_outbox SET status = 'failed', attempts = ?, last_error = ?, locked_by = NULL, locked_at = NULL, next_retry_at = DATE_ADD(NOW(3), INTERVAL ? SECOND), updated_at = NOW(3) WHERE id = ?",
            { replacements: [attemptNo, `No automatic journal mapping configured for event_type=${evt.event_type}`, backoffSeconds(attemptNo), evt.id] }
          );
          await sequelize.query(
            "INSERT INTO accounting_outbox_attempts (id, outbox_id, attempt_number, worker_id, status, error_message, attempted_at) VALUES (?, ?, ?, ?, 'failed', ?, NOW(3))",
            { replacements: [newId(), evt.id, attemptNo, workerId, `Unmapped event_type=${evt.event_type}`] }
          );
          skipped += 1;
          continue;
        }

        const jResult = await withTransaction(async (transaction) => {
          const j = await postJournalEntry(sequelize, transaction, {
            reference: `OBX-${evt.id.slice(0, 8).toUpperCase()}-${attemptNo}`,
            idempotencyKey: `outbox:${evt.event_key}`,
            voucherType: mapped.voucherType,
            transactionDate: mapped.transactionDate,
            sourceModule: "accounting_outbox",
            sourceId: evt.event_key,
            description: mapped.description,
            lines: mapped.lines,
          });
          await sequelize.query(
            "UPDATE accounting_event_outbox SET status = 'posted', attempts = ?, journal_id = ?, locked_by = NULL, locked_at = NULL, last_error = NULL, processed_at = NOW(3), updated_at = NOW(3) WHERE id = ?",
            { replacements: [attemptNo, j.id, evt.id], transaction }
          );
          await sequelize.query(
            "INSERT INTO accounting_outbox_attempts (id, outbox_id, attempt_number, worker_id, status, journal_id, attempted_at) VALUES (?, ?, ?, ?, 'posted', ?, NOW(3))",
            { replacements: [newId(), evt.id, attemptNo, workerId, j.id], transaction }
          );
          return j;
        });

        if (jResult) processed += 1;
      } catch (err) {
        const isDlq = attemptNo >= Number(evt.max_attempts || 5);
        const nextStatus = isDlq ? "dead_letter" : "failed";
        const errMsg = String(err.message || err).slice(0, 1000);
        await sequelize.query(
          "UPDATE accounting_event_outbox SET status = ?, attempts = ?, last_error = ?, locked_by = NULL, locked_at = NULL, next_retry_at = ?, updated_at = NOW(3) WHERE id = ?",
          {
            replacements: [
              nextStatus,
              attemptNo,
              errMsg,
              isDlq ? null : new Date(Date.now() + backoffSeconds(attemptNo) * 1000),
              evt.id,
            ],
          }
        );
        await sequelize.query(
          "INSERT INTO accounting_outbox_attempts (id, outbox_id, attempt_number, worker_id, status, error_message, attempted_at) VALUES (?, ?, ?, ?, ?, ?, NOW(3))",
          { replacements: [newId(), evt.id, attemptNo, workerId, nextStatus, errMsg] }
        );
        if (isDlq) deadLettered += 1;
        failed += 1;
      }
    }

    return { claimed: claimed.length, processed, failed, deadLettered, skipped };
  });
}

async function runReservationExpiryWorker(sequelize, { limit = 50 } = {}) {
  return recordWorkerRun(sequelize, "reservation_expiry", async () => {
    let processed = 0;
    let protectedCount = 0;
    let failed = 0;

    const [expired] = await sequelize.query(
      `SELECT * FROM stock_reservations
       WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= NOW(3)
       ORDER BY expires_at ASC LIMIT ?`,
      { replacements: [limit] }
    );

    for (const resv of expired) {
      try {
        await withTransaction(async (transaction) => {
          const [[locked]] = await sequelize.query(
            "SELECT * FROM stock_reservations WHERE id = ? FOR UPDATE",
            { replacements: [resv.id], transaction }
          );
          if (!locked || locked.status !== "active") return;

          // Safety gate: NEVER release reservation belonging to a confirmed/paid/packed/shipped/delivered order
          const [linkedOrders] = await sequelize.query(
            `SELECT id, status FROM orders WHERE reservation_id = ? LIMIT 1`,
            { replacements: [locked.id], transaction }
          ).catch(() => [[]]);
          if (linkedOrders.length && ["confirmed", "processing", "packed", "ready_for_pickup", "shipped", "out_for_delivery", "delivered"].includes(linkedOrders[0].status)) {
            protectedCount += 1;
            return;
          }

          const [items] = await sequelize.query(
            "SELECT * FROM stock_reservation_items WHERE reservation_id = ? AND status = 'active'",
            { replacements: [locked.id], transaction }
          );
          for (const item of items) {
            const qty = Math.max(0, Number(item.quantity || 0));
            if (qty <= 0) continue;
            await postStockMovement(
              {
                idempotencyKey: `resv-exp:${locked.id}:${item.id}`,
                movementType: "release_reserve",
                productId: item.product_id,
                variantId: item.variant_id || null,
                warehouseId: item.warehouse_id,
                quantity: qty,
                referenceType: "stock_reservation",
                referenceId: locked.id,
                reason: "Scheduled expiry release",
                actorUserId: null,
              },
              transaction
            );
            await sequelize.query(
              "UPDATE stock_reservation_items SET status = 'released', updated_at = NOW(3) WHERE id = ?",
              { replacements: [item.id], transaction }
            );
          }

          await sequelize.query(
            "UPDATE stock_reservations SET status = 'expired', updated_at = NOW(3) WHERE id = ?",
            { replacements: [locked.id], transaction }
          );
          processed += 1;
        });
      } catch {
        failed += 1;
      }
    }

    return { scanned: expired.length, processed, protectedCount, failed };
  });
}

async function runNotificationQueueWorker(sequelize, { limit = 50 } = {}) {
  return recordWorkerRun(sequelize, "notification_queue", async () => {
    let processed = 0;
    let disabledSkipped = 0;

    const [rows] = await sequelize.query(
      `SELECT * FROM notifications
       WHERE delivery_status = 'queued' AND attempts < max_attempts
       ORDER BY created_at ASC LIMIT ?`,
      { replacements: [limit] }
    );

    for (const n of rows) {
      const attemptNo = Number(n.attempts || 0) + 1;
      if (n.channel !== "in_app") {
        // Never falsely mark external SMS/Email/WhatsApp/Push as delivered without active provider
        await sequelize.query(
          "UPDATE notifications SET delivery_status = 'disabled_provider', attempts = ?, last_error = 'External provider not configured', updated_at = NOW(3) WHERE id = ?",
          { replacements: [attemptNo, n.id] }
        );
        await sequelize.query(
          "INSERT INTO notification_attempts (id, notification_id, attempt_number, status, error_message, attempted_at) VALUES (?, ?, ?, 'disabled_provider', 'External provider inactive', NOW(3))",
          { replacements: [newId(), n.id, attemptNo] }
        );
        disabledSkipped += 1;
        continue;
      }
      await sequelize.query(
        "UPDATE notifications SET delivery_status = 'delivered', attempts = ?, processed_at = NOW(3), updated_at = NOW(3) WHERE id = ?",
        { replacements: [attemptNo, n.id] }
      );
      await sequelize.query(
        "INSERT INTO notification_attempts (id, notification_id, attempt_number, status, attempted_at) VALUES (?, ?, ?, 'delivered', NOW(3))",
        { replacements: [newId(), n.id, attemptNo] }
      );
      processed += 1;
    }

    return { scanned: rows.length, processed, disabledSkipped };
  });
}

module.exports = {
  backoffSeconds,
  buildJournalFromOutboxEvent,
  runAccountingOutboxWorker,
  runReservationExpiryWorker,
  runNotificationQueueWorker,
};
