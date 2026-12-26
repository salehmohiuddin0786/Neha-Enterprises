# Neha Enterprises — Backend Architecture (Phase 2A)

## 1. Directory Layout (`backend/`)
```
backend/
  src/
    config/          # env.js, sequelizeConfig.js, database.js, logger.js, openapi.js
    controllers/     # authController.js, adminController.js
    routes/          # api.js (/api/v1/*)
    services/        # sessionService.js, rbacService.js, auditService.js, providerAdapters.js
    models/          # index.js (12 Sequelize models + scopes + associations)
    middleware/      # security.js, auth.js
    validators/      # schemas.js (Zod strict schemas)
    permissions/     # rbacConstants.js (9 roles, 8 actions, 5+1 sensitive flags)
    utils/           # crypto.js, password.js, money.js, response.js, sanitizeUser.js
    errors/          # AppError.js
    scripts/         # bootstrapOwner.js (idempotent CLI owner setup)
    app.js           # Express factory (shared by server.js & Supertest)
    server.js        # Connection retry + graceful SIGINT/SIGTERM shutdown
  migrations/        # Additive Sequelize migrations only
  seeders/           # Idempotent RBAC & settings seeds (no fake business data)
  tests/             # Jest + Supertest integration suite (dedicated test DB)
  .env.example
  .env.production.example
  .sequelizerc
  package.json
```

## 2. Technology Choices (Consistent CommonJS, JavaScript Only)
- **Runtime**: Node.js `v24.20.0`, npm `11.19.0`
- **Framework**: Express `4.21.2`
- **Database / ORM**: MySQL `9.1.0` (`utf8mb4` / `utf8mb4_0900_ai_ci`, InnoDB), `mysql2` `3.12.0`, Sequelize `6.37.x`, `sequelize-cli` `6.6.x`
- **Security**: `bcryptjs` (pure JS, configurable rounds default `12`), `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `zod` (strict anti-mass-assignment)
- **Observability & Docs**: `pino` + `pino-http` (secret redaction), `swagger-ui-express` (disabled in production)
- **Testing**: `jest` `29.7.0`, `supertest` `7.0.0`

## 3. Port Configuration
- Port `3000`: Occupied locally by unrelated `node` process (`PID 29860`) — untouched.
- Port `5000`: Occupied locally by unrelated `Salad.Bowl.Service` (`PID 27212`) — untouched.
- **Default Backend Port**: **`5050`** (`PORT` env-configurable).
- **MySQL**: Existing `wampmysqld64` service on port **`3306`**.
