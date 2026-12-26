/**
 * Separate Synthetic Admin Auth & Permission Service (Demo Preview Only).
 *
 * Strictly separate from customer `demoSession`!
 * Production permissions MUST be enforced by backend APIs.
 */

import {
  ADMIN_SESSION_TTL_MS,
  ROLE_PERMISSIONS,
  SENSITIVE_ACCESS,
  SYNTHETIC_ADMIN_USERS,
} from "../lib/adminConstants.js";

export function createAdminDemoSession(adminId = SYNTHETIC_ADMIN_USERS[0].id, nowMs = Date.now()) {
  const user =
    SYNTHETIC_ADMIN_USERS.find((u) => u.id === adminId) || SYNTHETIC_ADMIN_USERS[0];
  return {
    mode: "synthetic-admin-demo",
    adminId: user.id,
    user: { ...user },
    createdAt: new Date(nowMs).toISOString(),
    expiresAtMs: nowMs + ADMIN_SESSION_TTL_MS,
  };
}

export function isAdminSessionExpired(session, nowMs = Date.now()) {
  if (!session || typeof session !== "object" || !session.adminId) return true;
  if (!Number.isFinite(Number(session.expiresAtMs))) return true;
  return nowMs >= Number(session.expiresAtMs);
}

export function hasAdminPermission(role, moduleKey, action = "view") {
  const grants = ROLE_PERMISSIONS[role];
  if (!grants) return false;
  if (grants["*"] && grants["*"].includes(action)) return true;
  const modActions = grants[moduleKey];
  return Array.isArray(modActions) && modActions.includes(action);
}

export function hasSensitiveAccess(role, flagName) {
  const allowed = SENSITIVE_ACCESS[flagName];
  return Array.isArray(allowed) && allowed.includes(role);
}
