const { AuditLog } = require("../models");
const { newId, redactSecrets } = require("../utils/crypto");

/**
 * Append-only, secret-redacting, transaction-aware Audit Log service.
 */
async function recordAudit(
  {
    actorUserId = null,
    actorRole = null,
    action,
    entityType,
    entityId = null,
    requestId = null,
    before = null,
    after = null,
    reason = null,
    result = "success",
    ipAddress = null,
  },
  { transaction = undefined } = {}
) {
  return AuditLog.create(
    {
      id: newId(),
      actorUserId,
      actorRole,
      action,
      entityType,
      entityId: entityId ? String(entityId) : null,
      requestId,
      beforeJson: before ? redactSecrets(before) : null,
      afterJson: after ? redactSecrets(after) : null,
      reason: reason ? String(reason).slice(0, 255) : null,
      result,
      ipAddress: ipAddress ? String(ipAddress).slice(0, 64) : null,
      status: "recorded",
    },
    { transaction }
  );
}

module.exports = { recordAudit };
