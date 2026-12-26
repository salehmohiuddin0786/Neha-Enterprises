const { Sequelize } = require("sequelize");
const env = require("./env");
const logger = require("./logger");

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: "mysql",
  timezone: "+00:00",
  logging: false,
  dialectOptions: {
    charset: "utf8mb4",
    supportBigNumbers: true,
    bigNumberStrings: false,
    connectTimeout: env.db.connectTimeoutMs,
  },
  pool: {
    max: env.db.poolMax,
    min: env.db.poolMin,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    charset: "utf8mb4",
    collate: "utf8mb4_0900_ai_ci",
    underscored: true,
    timestamps: true,
  },
});

async function connectWithRetry({ retries = 3, delayMs = 1000 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await sequelize.authenticate();
      logger.info({ db: env.db.name, attempt }, "MySQL connection established");
      return true;
    } catch (err) {
      logger.warn({ attempt, code: err?.original?.code || err.name }, "MySQL connection attempt failed");
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, delayMs * attempt));
    }
  }
  return false;
}

async function checkReadiness() {
  try {
    await sequelize.authenticate();
    return { ok: true, database: env.db.name };
  } catch (err) {
    return { ok: false, error: err?.original?.code || "DB_UNAVAILABLE" };
  }
}

async function withTransaction(fn) {
  return sequelize.transaction(fn);
}

async function closeDatabase() {
  try {
    await sequelize.close();
    logger.info("MySQL connection pool closed");
  } catch (err) {
    logger.error({ code: err?.name }, "Error closing MySQL pool");
  }
}

module.exports = {
  sequelize,
  connectWithRetry,
  checkReadiness,
  withTransaction,
  closeDatabase,
};
