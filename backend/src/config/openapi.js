const openapiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Neha Enterprises Backend API (Phase 2A Foundation)",
    version: "1.0.0",
    description:
      "Foundation authentication, session management, RBAC, business settings, and append-only audit log APIs for Neha Enterprises. External providers (SMS/Email/OAuth/Payments) remain disabled in Phase 2A.",
  },
  servers: [{ url: "/api/v1", description: "Versioned REST API v1" }],
  components: {
    securitySchemes: {
      customerCookie: { type: "apiKey", in: "cookie", name: "neha_cust_sid" },
      adminCookie: { type: "apiKey", in: "cookie", name: "neha_adm_sid" },
      csrfHeader: { type: "apiKey", in: "header", name: "X-CSRF-Token" },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          ok: { type: "boolean", example: false },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              message: { type: "string" },
              fields: { type: "object", additionalProperties: { type: "string" } },
              requestId: { type: "string" },
            },
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["identifier", "password"],
        properties: {
          identifier: { type: "string", example: "customer@example.invalid" },
          password: { type: "string", format: "password" },
        },
      },
      RegisterRequest: {
        type: "object",
        required: ["fullName", "password"],
        properties: {
          fullName: { type: "string", example: "Synthetic Customer" },
          email: { type: "string", format: "email" },
          mobile: { type: "string", example: "9876543210" },
          password: { type: "string", format: "password" },
          promoConsent: { type: "boolean", default: false },
          preferredLanguage: { type: "string", enum: ["en", "hi", "te", "mr"], default: "en" },
        },
      },
    },
  },
  paths: {
    "/health": { get: { summary: "Service health status", responses: { 200: { description: "OK" } } } },
    "/ready": { get: { summary: "Database readiness probe", responses: { 200: { description: "Ready" }, 503: { description: "DB unavailable" } } } },
    "/settings/public": { get: { summary: "Non-sensitive public business settings", responses: { 200: { description: "Public settings list" } } } },
    "/auth/register": { post: { summary: "Register customer account", requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/RegisterRequest" } } } }, responses: { 201: { description: "Created" }, 400: { description: "Validation error" }, 409: { description: "Duplicate" } } } },
    "/auth/login": { post: { summary: "Customer login (sets HttpOnly neha_cust_sid)", requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } } } }, responses: { 200: { description: "Authenticated" }, 401: { description: "Invalid credentials" }, 429: { description: "Rate limited" } } } },
    "/auth/logout": { post: { summary: "Revoke customer session & clear cookie", security: [{ customerCookie: [], csrfHeader: [] }], responses: { 200: { description: "Logged out" } } } },
    "/auth/me": { get: { summary: "Current authenticated customer", security: [{ customerCookie: [] }], responses: { 200: { description: "User profile" }, 401: { description: "Unauthenticated" } } } },
    "/auth/change-password": { post: { summary: "Change customer password & revoke other sessions", security: [{ customerCookie: [], csrfHeader: [] }], responses: { 200: { description: "Changed" } } } },
    "/auth/forgot-password": { post: { summary: "Log recovery request (provider disabled)", responses: { 200: { description: "Generic accepted response" } } } },
    "/auth/reset-password": { post: { summary: "Complete single-use password reset", responses: { 200: { description: "Reset complete" }, 400: { description: "Invalid/expired token" } } } },
    "/auth/sessions": { get: { summary: "List customer sessions", security: [{ customerCookie: [] }], responses: { 200: { description: "Sessions" } } } },
    "/auth/sessions/{id}": { delete: { summary: "Revoke a customer session", security: [{ customerCookie: [], csrfHeader: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { 200: { description: "Revoked" } } } },
    "/account/profile": {
      get: { summary: "Get own customer profile", security: [{ customerCookie: [] }], responses: { 200: { description: "OK" } } },
      patch: { summary: "Update own customer profile", security: [{ customerCookie: [], csrfHeader: [] }], responses: { 200: { description: "Updated" } } },
    },
    "/admin/auth/login": { post: { summary: "Admin ERP login (sets isolated neha_adm_sid)", requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } } } }, responses: { 200: { description: "Authenticated" }, 403: { description: "Not staff" } } } },
    "/admin/auth/logout": { post: { summary: "Admin logout", security: [{ adminCookie: [], csrfHeader: [] }], responses: { 200: { description: "OK" } } } },
    "/admin/auth/me": { get: { summary: "Current authenticated admin + RBAC grants", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" } } } },
    "/admin/profile": {
      get: { summary: "Get own staff profile", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" } } },
      patch: { summary: "Update own staff profile", security: [{ adminCookie: [], csrfHeader: [] }], responses: { 200: { description: "OK" } } },
    },
    "/admin/staff": { get: { summary: "List staff (requires staff:view; PII masked without flag)", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" }, 403: { description: "Forbidden" } } } },
    "/admin/roles": { get: { summary: "List roles (requires roles:view)", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" } } } },
    "/admin/permissions": { get: { summary: "List granular permissions (requires roles:view)", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" } } } },
    "/admin/roles/assign": { post: { summary: "Assign role (requires super-admin / canManageRoles)", security: [{ adminCookie: [], csrfHeader: [] }], responses: { 200: { description: "Assigned" }, 403: { description: "Forbidden" } } } },
    "/admin/roles/revoke": { post: { summary: "Revoke role (protects final active owner)", security: [{ adminCookie: [], csrfHeader: [] }], responses: { 200: { description: "Revoked" }, 409: { description: "Final owner guard" } } } },
    "/admin/settings": { get: { summary: "List settings (sensitive masked without flag)", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" } } } },
    "/admin/settings/{key}": { patch: { summary: "Update setting (requires settings:edit)", security: [{ adminCookie: [], csrfHeader: [] }], parameters: [{ name: "key", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "Updated" } } } },
    "/admin/audit-logs": { get: { summary: "Paginated append-only audit logs (requires audit:view)", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" } } } },
    "/admin/access/pricing": { get: { summary: "Field-level pricing/margin access check", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" }, 403: { description: "Forbidden" } } } },
    "/admin/access/finance": { get: { summary: "Financial reports access check (canViewFinancialReports)", security: [{ adminCookie: [] }], responses: { 200: { description: "OK" }, 403: { description: "Forbidden" } } } },
  },
};

module.exports = openapiSpec;
