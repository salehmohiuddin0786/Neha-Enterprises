const { Op } = require("sequelize");
const env = require("../config/env");
const { AuthSession } = require("../models");
const { newId, generateOpaqueToken, hashToken, timingSafeEqualHex } = require("../utils/crypto");

function cookieNamesForContext(context) {
  return context === "admin"
    ? { sessionCookie: env.cookies.adminSession, csrfCookie: env.cookies.adminCsrf }
    : { sessionCookie: env.cookies.customerSession, csrfCookie: env.cookies.customerCsrf };
}

function getCookieBaseOptions(httpOnly, cookiePath = "/api/v1") {
  const opts = {
    httpOnly,
    secure: env.cookies.secure,
    sameSite: env.cookies.sameSite,
    path: cookiePath,
  };
  if (env.cookies.domain) opts.domain = env.cookies.domain;
  return opts;
}

async function createSession({ userId, context, ipAddress = null, userAgent = null }, { transaction = undefined } = {}) {
  const rawToken = generateOpaqueToken(32);
  const rawCsrf = generateOpaqueToken(24);
  const ttlMs = context === "admin" ? env.auth.adminSessionTtlMs : env.auth.customerSessionTtlMs;
  const expiresAt = new Date(Date.now() + ttlMs);

  const session = await AuthSession.create(
    {
      id: newId(),
      userId,
      context,
      tokenHash: hashToken(rawToken),
      csrfTokenHash: hashToken(rawCsrf),
      ipAddress: ipAddress ? String(ipAddress).slice(0, 64) : null,
      userAgent: userAgent ? String(userAgent).slice(0, 255) : null,
      expiresAt,
      lastSeenAt: new Date(),
      status: "active",
    },
    { transaction }
  );

  return { session, rawToken, rawCsrf, expiresAt };
}

function attachSessionCookies(res, context, { rawToken, rawCsrf, expiresAt }) {
  const { sessionCookie, csrfCookie } = cookieNamesForContext(context);
  const maxAge = Math.max(0, expiresAt.getTime() - Date.now());
  // Session cookie stays HttpOnly scoped to /api/v1; readable CSRF double-submit cookie uses path=/ so frontend JS on /admin, /cart, /checkout can send X-CSRF-Token
  res.cookie(sessionCookie, rawToken, { ...getCookieBaseOptions(true, "/api/v1"), maxAge });
  res.cookie(csrfCookie, rawCsrf, { ...getCookieBaseOptions(false, "/"), maxAge });
}

function clearSessionCookies(res, context) {
  const { sessionCookie, csrfCookie } = cookieNamesForContext(context);
  res.clearCookie(sessionCookie, getCookieBaseOptions(true, "/api/v1"));
  res.clearCookie(csrfCookie, getCookieBaseOptions(false, "/"));
}

async function resolveSession(rawToken, expectedContext) {
  if (!rawToken || typeof rawToken !== "string") return null;
  const tokenHash = hashToken(rawToken);
  const session = await AuthSession.scope("withSecret").findOne({
    where: { tokenHash, context: expectedContext, status: "active" },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await session.update({ status: "expired" });
    return null;
  }
  // Best-effort heartbeat
  await session.update({ lastSeenAt: new Date() });
  return session;
}

function verifyCsrfToken(session, headerToken) {
  if (!session || !headerToken || typeof headerToken !== "string") return false;
  return timingSafeEqualHex(session.csrfTokenHash, hashToken(headerToken));
}

async function revokeSessionById(sessionId, reason = "logout", { transaction = undefined } = {}) {
  const [updated] = await AuthSession.update(
    { status: "revoked", revokedAt: new Date(), revokedReason: reason },
    { where: { id: sessionId, status: "active" }, transaction }
  );
  return updated > 0;
}

async function revokeAllUserSessions(userId, { context = null, exceptSessionId = null, reason = "security_event", transaction = undefined } = {}) {
  const where = { userId, status: "active" };
  if (context) where.context = context;
  if (exceptSessionId) where.id = { [Op.ne]: exceptSessionId };
  const [count] = await AuthSession.update(
    { status: "revoked", revokedAt: new Date(), revokedReason: reason },
    { where, transaction }
  );
  return count;
}

module.exports = {
  cookieNamesForContext,
  createSession,
  attachSessionCookies,
  clearSessionCookies,
  resolveSession,
  verifyCsrfToken,
  revokeSessionById,
  revokeAllUserSessions,
};
