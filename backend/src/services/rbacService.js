const { Role, Permission, UserRole } = require("../models");
const { hasSensitiveFlag, SENSITIVE_FLAGS } = require("../permissions/rbacConstants");

/**
 * Loads active roles & granular permissions for a user directly from MySQL.
 * Deny-by-default: missing grant => denied.
 */
async function getUserAccessContext(userId) {
  const userRoles = await UserRole.findAll({
    where: { userId, status: "active" },
    include: [
      {
        model: Role,
        as: "role",
        where: { status: "active" },
        required: true,
        include: [
          {
            model: Permission,
            as: "permissions",
            where: { status: "active" },
            required: false,
            through: { where: { status: "active" }, attributes: [] },
          },
        ],
      },
    ],
  });

  const roleSlugs = [];
  const roleNames = [];
  const permSet = new Set();

  for (const ur of userRoles) {
    if (!ur.role) continue;
    roleSlugs.push(ur.role.slug);
    roleNames.push(ur.role.name);
    for (const p of ur.role.permissions || []) {
      permSet.add(`${p.moduleKey}:${p.actionKey}`);
    }
  }

  const flags = {};
  for (const flag of Object.keys(SENSITIVE_FLAGS)) {
    flags[flag] = hasSensitiveFlag(roleSlugs, flag);
  }

  return {
    roles: roleSlugs,
    roleNames,
    permissions: Array.from(permSet).sort(),
    permissionSet: permSet,
    sensitiveFlags: flags,
  };
}

function hasPermission(accessContext, moduleKey, actionKey) {
  if (!accessContext || !accessContext.permissionSet) return false;
  return accessContext.permissionSet.has(`${moduleKey}:${actionKey}`);
}

async function countActiveSuperAdmins({ excludeUserId = null, transaction = undefined } = {}) {
  const [result] = await UserRole.sequelize.query(
    `SELECT COUNT(DISTINCT ur.user_id) AS cnt
     FROM user_roles ur
     JOIN roles r ON r.id = ur.role_id
     JOIN users u ON u.id = ur.user_id
     WHERE ur.status = 'active'
       AND r.slug = 'super-admin'
       AND r.status = 'active'
       AND u.status = 'active'
       ${excludeUserId ? "AND u.id <> :excludeUserId" : ""}`,
    {
      replacements: excludeUserId ? { excludeUserId } : {},
      transaction,
    }
  );
  return Number(result?.[0]?.cnt || 0);
}

module.exports = {
  getUserAccessContext,
  hasPermission,
  countActiveSuperAdmins,
};
