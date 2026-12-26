function sendOk(res, data = null, { status = 200, meta = undefined, message = undefined } = {}) {
  const body = { ok: true, data };
  if (message) body.message = message;
  if (meta) body.meta = meta;
  if (res.locals.requestId) body.requestId = res.locals.requestId;
  return res.status(status).json(body);
}

function sendError(res, err) {
  const status = err.statusCode || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message = status >= 500 ? "An unexpected server error occurred." : err.message;
  const payload = {
    ok: false,
    error: {
      code,
      message,
      ...(err.fields ? { fields: err.fields } : {}),
      ...(res.locals.requestId ? { requestId: res.locals.requestId } : {}),
    },
  };
  return res.status(status).json(payload);
}

function formatUtcToIst(date) {
  if (!date) return null;
  return new Date(date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

module.exports = { sendOk, sendError, formatUtcToIst };
