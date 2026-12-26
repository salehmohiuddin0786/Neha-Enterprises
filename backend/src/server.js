const env = require("./config/env");
const logger = require("./config/logger");
const { connectWithRetry, closeDatabase } = require("./config/database");
const { createApp } = require("./app");

async function start() {
  try {
    await connectWithRetry({ retries: 3, delayMs: 1000 });
  } catch (err) {
    logger.error({ code: err?.original?.code || err.name }, "Starting without initial DB connection — /ready will report 503");
  }

  const app = createApp();
  const server = app.listen(env.port, env.host, () => {
    logger.info({ host: env.host, port: env.port, swagger: env.docs.enableSwagger }, "Neha Enterprises Backend listening");
  });

  async function shutdown(signal) {
    logger.info({ signal }, "Graceful shutdown initiated");
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start();
