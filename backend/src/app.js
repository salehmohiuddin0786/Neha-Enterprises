const express = require("express");
const cookieParser = require("cookie-parser");
const pinoHttp = require("pino-http");
const swaggerUi = require("swagger-ui-express");
const env = require("./config/env");
const logger = require("./config/logger");
const openapiSpec = require("./config/openapi");
const apiRouter = require("./routes/api");
const {
  requestIdMiddleware,
  createHelmet,
  createCors,
  createGeneralLimiter,
  notFoundHandler,
  errorHandler,
} = require("./middleware/security");

function createApp() {
  const app = express();
  app.disable("x-powered-by");
  if (env.trustProxy > 0) app.set("trust proxy", env.trustProxy);

  app.use(requestIdMiddleware);
  app.use(createHelmet());
  app.use(createCors());
  app.use(express.json({ limit: "256kb" }));
  app.use(express.urlencoded({ extended: false, limit: "64kb" }));
  app.use(cookieParser());
  app.use(
    pinoHttp({
      logger,
      genReqId: (_req, res) => res.locals.requestId,
      autoLogging: !env.isTest,
    })
  );
  app.use(createGeneralLimiter());

  if (env.docs.enableSwagger) {
    app.get("/api/v1/openapi.json", (_req, res) => res.json(openapiSpec));
    app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapiSpec, { explorer: false }));
  }

  app.use("/api/v1", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
