const pino = require("pino");
const env = require("./env");

const logger = pino({
  level: env.logging.level,
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      "req.headers['x-csrf-token']",
      "*.password",
      "*.passwordHash",
      "*.password_hash",
      "*.token",
      "*.tokenHash",
      "*.token_hash",
      "*.secret",
      "*.otp",
      "*.code",
      "*.dbPassword",
    ],
    censor: "[REDACTED]",
  },
  base: { service: "neha-enterprises-backend", env: env.nodeEnv },
});

module.exports = logger;
