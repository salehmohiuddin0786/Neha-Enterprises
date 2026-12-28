/**
 * Production Background Worker Runner (Phase 4F).
 *
 * Usage:
 *   node src/scripts/runWorkers.js --once   (run one pass of all 3 workers and exit)
 *   node src/scripts/runWorkers.js          (loop safely with graceful SIGINT/SIGTERM)
 */
const { sequelize, closeDatabase } = require("../config/database");
const logger = require("../config/logger");
const {
  runAccountingOutboxWorker,
  runReservationExpiryWorker,
  runNotificationQueueWorker,
} = require("../services/workersService");

const once = process.argv.includes("--once");
const intervalMs = Math.max(10000, Number(process.env.WORKER_INTERVAL_MS || 60000));
let stopping = false;

async function runCycle() {
  const [outbox, expiry, notif] = await Promise.all([
    runAccountingOutboxWorker(sequelize, { workerId: `worker-${process.pid}` }),
    runReservationExpiryWorker(sequelize),
    runNotificationQueueWorker(sequelize),
  ]);
  logger.info({ outbox, expiry, notif }, "Background worker cycle completed");
}

async function main() {
  try {
    await sequelize.authenticate();
    if (once) {
      await runCycle();
      await closeDatabase();
      process.exit(0);
    }
    const onStop = async (sig) => {
      if (stopping) return;
      stopping = true;
      logger.info({ sig }, "Shutting down background worker runner gracefully");
      await closeDatabase();
      process.exit(0);
    };
    process.on("SIGINT", () => onStop("SIGINT"));
    process.on("SIGTERM", () => onStop("SIGTERM"));

    while (!stopping) {
      try { await runCycle(); }
      catch (err) { logger.error({ err: String(err.message || err) }, "Worker cycle error"); }
      if (!stopping) await new Promise((r) => setTimeout(r, intervalMs));
    }
  } catch (err) {
    logger.error({ err: String(err.message || err) }, "Worker fatal startup error");
    await closeDatabase().catch(() => {});
    process.exit(1);
  }
}

main();
