const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const shared = {
  dialect: "mysql",
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  timezone: "+00:00",
  dialectOptions: {
    charset: "utf8mb4",
    supportBigNumbers: true,
    bigNumberStrings: false,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000),
  },
  define: {
    charset: "utf8mb4",
    collate: "utf8mb4_0900_ai_ci",
    underscored: true,
    timestamps: true,
  },
  logging: false,
};

module.exports = {
  development: {
    ...shared,
    username: process.env.DB_USER || "neha_dev_app",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "neha_enterprises_dev",
  },
  test: {
    ...shared,
    username: process.env.TEST_DB_USER || process.env.DB_USER || "neha_test_app",
    password: process.env.TEST_DB_PASSWORD || process.env.DB_PASSWORD || "",
    database: process.env.TEST_DB_NAME || "neha_enterprises_test",
  },
  production: {
    ...shared,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    pool: {
      max: Number(process.env.DB_POOL_MAX || 20),
      min: Number(process.env.DB_POOL_MIN || 2),
      acquire: 30000,
      idle: 10000,
    },
  },
};
