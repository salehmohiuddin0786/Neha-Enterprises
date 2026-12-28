/**
 * Authorized System Health & Monitoring Endpoint (Phase 4F).
 * Strictly exposes operational telemetry ONLY — ZERO secrets, env vars, or passwords.
 */
const os = require("os");
const { sequelize, checkReadiness } = require("../config/database");
const { sendOk } = require("../utils/response");
const { getProviderStatus } = require("../services/providerAdapters");

async function getSystemHealth(_req, res, next) {
  try {
    const db = await checkReadiness();
    const q1 = async (sql) => {
      try { const [[r]] = await sequelize.query(sql); return Number(Object.values(r)[0] || 0); }
      catch { return 0; }
    };
    const [outboxPending, outboxFailed, outboxDlq, activeExpiredResv, notifQueued] = await Promise.all([
      q1("SELECT COUNT(*) FROM accounting_event_outbox WHERE status='pending'"),
      q1("SELECT COUNT(*) FROM accounting_event_outbox WHERE status='failed'"),
      q1("SELECT COUNT(*) FROM accounting_event_outbox WHERE status='dead_letter'"),
      q1("SELECT COUNT(*) FROM stock_reservations WHERE status='active' AND expires_at IS NOT NULL AND expires_at <= NOW(3)"),
      q1("SELECT COUNT(*) FROM notifications WHERE delivery_status='queued'"),
    ]);
    const [recentRuns] = await sequelize.query(
      "SELECT worker_name, run_id, status, processed_count, failed_count, started_at, finished_at FROM worker_runs ORDER BY started_at DESC LIMIT 10"
    ).catch(() => [[]]);

    const mem = process.memoryUsage();
    return sendOk(res, {
      status: db.ok ? "healthy" : "degraded",
      uptimeSeconds: Math.round(process.uptime()),
      nodeVersion: process.version,
      memoryMb: {
        rss: Math.round(mem.rss / 1048576),
        heapUsed: Math.round(mem.heapUsed / 1048576),
      },
      hostFreeMemMb: Math.round(os.freemem() / 1048576),
      database: { ok: db.ok, name: db.database || null },
      queues: {
        accountingOutbox: { pending: outboxPending, failed: outboxFailed, deadLetter: outboxDlq },
        expiredActiveReservations: activeExpiredResv,
        notificationsQueued: notifQueued,
      },
      providers: getProviderStatus(),
      recentWorkerRuns: recentRuns,
      timestampUtc: new Date().toISOString(),
    });
  } catch (err) { return next(err); }
}

module.exports = { getSystemHealth };
