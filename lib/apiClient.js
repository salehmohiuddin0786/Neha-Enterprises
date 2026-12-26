/**
 * Reusable Frontend API Client (Phase 2A Backend Foundation).
 *
 * - Configurable API base URL & explicit auth mode (`demo` | `backend`)
 * - Credentials (`include`) for HTTP-only session cookies
 * - Automatic CSRF header attachment for mutating requests
 * - Timeout + AbortController cancellation
 * - Safe retry ONLY for idempotent GET requests on network error
 * - NEVER retries non-idempotent POST/PUT/PATCH/DELETE
 * - NEVER silently falls back to demo auth on backend failure
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5050/api/v1";

export function isBackendAuthEnabled() {
  return process.env.NEXT_PUBLIC_AUTH_MODE === "backend";
}

export class ApiError extends Error {
  constructor({ status = 0, code = "NETWORK_ERROR", message = "Network request failed.", fields = null, requestId = null }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.requestId = requestId;
  }
}

function readCookie(name) {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function apiRequest(
  path,
  {
    method = "GET",
    body = undefined,
    csrfContext = "customer",
    timeoutMs = 10000,
    signal = undefined,
    retries = method === "GET" ? 1 : 0,
    headers = {},
  } = {}
) {
  const upperMethod = method.toUpperCase();
  const safeRetries = upperMethod === "GET" ? Math.max(0, Math.min(2, retries)) : 0;
  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const reqHeaders = { Accept: "application/json", ...headers };
  if (body !== undefined) reqHeaders["Content-Type"] = "application/json";

  if (MUTATING.has(upperMethod)) {
    const csrfCookieName = csrfContext === "admin" ? "neha_adm_csrf" : "neha_cust_csrf";
    const csrfVal = readCookie(csrfCookieName);
    if (csrfVal) reqHeaders["X-CSRF-Token"] = csrfVal;
  }

  for (let attempt = 0; attempt <= safeRetries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    if (signal) signal.addEventListener("abort", onAbort, { once: true });

    try {
      const res = await fetch(url, {
        method: upperMethod,
        credentials: "include",
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const isJson = (res.headers.get("content-type") || "").includes("application/json");
      const payload = isJson ? await res.json().catch(() => null) : null;

      if (!res.ok) {
        const err = payload?.error || {};
        throw new ApiError({
          status: res.status,
          code: err.code || (res.status === 401 ? "UNAUTHENTICATED" : res.status === 403 ? "FORBIDDEN" : "HTTP_ERROR"),
          message: err.message || `Request failed with status ${res.status}.`,
          fields: err.fields || null,
          requestId: err.requestId || payload?.requestId || null,
        });
      }

      return payload;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (err?.name === "AbortError") {
        throw new ApiError({ status: 0, code: "TIMEOUT_OR_ABORTED", message: "Request timed out or was cancelled." });
      }
      if (attempt < safeRetries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      throw new ApiError({
        status: 0,
        code: "BACKEND_UNAVAILABLE",
        message: "Unable to reach the Neha Enterprises backend server. Please try again shortly.",
      });
    } finally {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener("abort", onAbort);
    }
  }
  throw new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Request failed." });
}

export const apiClient = {
  get: (path, opts = {}) => apiRequest(path, { ...opts, method: "GET" }),
  post: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "POST", body }),
  patch: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "PATCH", body }),
  delete: (path, opts = {}) => apiRequest(path, { ...opts, method: "DELETE" }),
};
