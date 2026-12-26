const { Op } = require("sequelize");
const { withTransaction } = require("../config/database");
const {
  User,
  CustomerProfile,
  StaffProfile,
  Role,
  Permission,
  UserRole,
  BusinessSetting,
  AuditLog,
} = require("../models");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { sanitizeUser } = require("../utils/sanitizeUser");
const { countActiveSuperAdmins, getUserAccessContext } = require("../services/rbacService");
const { recordAudit } = require("../services/auditService");

// ---- Customer Self-Service Profile ----
async function getCustomerProfile(req, res) {
  return sendOk(res, { user: sanitizeUser(req.auth.user) });
}

async function updateCustomerProfile(req, res, next) {
  try {
    const { fullName, preferredLanguage, promoConsent } = req.body;
    const before = {
      fullName: req.auth.user.fullName,
      preferredLanguage: req.auth.user.customerProfile?.preferredLanguage,
      promoConsent: req.auth.user.customerProfile?.promoConsent,
    };

    await withTransaction(async (transaction) => {
      if (fullName !== undefined) {
        await User.update({ fullName }, { where: { id: req.auth.user.id }, transaction });
      }
      if (preferredLanguage !== undefined || promoConsent !== undefined) {
        const [profile] = await CustomerProfile.findOrCreate({
          where: { userId: req.auth.user.id },
          defaults: {
            id: newId(),
            userId: req.auth.user.id,
            preferredLanguage: preferredLanguage || "en",
            promoConsent: Boolean(promoConsent),
            customerGroup: "retail",
            status: "active",
          },
          transaction,
        });
        const patch = {};
        if (preferredLanguage !== undefined) patch.preferredLanguage = preferredLanguage;
        if (promoConsent !== undefined) patch.promoConsent = Boolean(promoConsent);
        if (Object.keys(patch).length > 0) await profile.update(patch, { transaction });
      }
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: "customer",
          action: "customer.profile_updated",
          entityType: "user",
          entityId: req.auth.user.id,
          requestId: res.locals.requestId,
          before,
          after: req.body,
          ipAddress: req.ip,
        },
        { transaction }
      );
    });

    const refreshed = await User.findByPk(req.auth.user.id, {
      include: [{ model: CustomerProfile, as: "customerProfile" }],
    });
    return sendOk(res, { user: sanitizeUser(refreshed) });
  } catch (err) {
    return next(err);
  }
}

// ---- Staff Profile & Directory ----
async function getMyStaffProfile(req, res) {
  return sendOk(res, { user: sanitizeUser(req.auth.user, req.auth.access) });
}

async function updateMyStaffProfile(req, res, next) {
  try {
    const { fullName, department, designation, assignedLocation } = req.body;
    await withTransaction(async (transaction) => {
      if (fullName !== undefined) {
        await User.update({ fullName }, { where: { id: req.auth.user.id }, transaction });
      }
      if (req.auth.user.staffProfile) {
        const patch = {};
        if (department !== undefined) patch.department = department;
        if (designation !== undefined) patch.designation = designation;
        if (assignedLocation !== undefined) patch.assignedLocation = assignedLocation;
        if (Object.keys(patch).length > 0) {
          await StaffProfile.update(patch, { where: { userId: req.auth.user.id }, transaction });
        }
      }
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "staff.profile_updated",
          entityType: "user",
          entityId: req.auth.user.id,
          requestId: res.locals.requestId,
          after: req.body,
          ipAddress: req.ip,
        },
        { transaction }
      );
    });

    const refreshed = await User.findByPk(req.auth.user.id, {
      include: [{ model: StaffProfile, as: "staffProfile" }],
    });
    return sendOk(res, { user: sanitizeUser(refreshed, req.auth.access) });
  } catch (err) {
    return next(err);
  }
}

async function listStaff(req, res, next) {
  try {
    const canSeeFullPii = req.auth.access.sensitiveFlags.canViewFullCustomerPII || req.auth.access.roles.includes("super-admin");
    const staff = await User.findAll({
      where: { userType: { [Op.in]: ["staff", "both"] } },
      include: [
        { model: StaffProfile, as: "staffProfile" },
        { model: Role, as: "roles", attributes: ["id", "slug", "name"], through: { where: { status: "active" }, attributes: [] } },
      ],
      order: [["createdAt", "DESC"]],
    });
    return sendOk(res, {
      staff: staff.map((u) => {
        const clean = sanitizeUser(u);
        if (!canSeeFullPii) {
          clean.email = clean.email ? "[MASKED]" : null;
          clean.mobile = clean.mobile ? "[MASKED]" : null;
        }
        clean.roles = (u.roles || []).map((r) => ({ slug: r.slug, name: r.name }));
        return clean;
      }),
    });
  } catch (err) {
    return next(err);
  }
}

// ---- Roles & Permissions ----
async function listRoles(_req, res, next) {
  try {
    const roles = await Role.findAll({
      where: { status: "active" },
      include: [
        {
          model: Permission,
          as: "permissions",
          where: { status: "active" },
          required: false,
          through: { where: { status: "active" }, attributes: [] },
        },
      ],
      order: [["name", "ASC"]],
    });
    return sendOk(res, {
      roles: roles.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        isSystem: r.isSystem,
        permissionCount: (r.permissions || []).length,
        permissions: (r.permissions || []).map((p) => `${p.moduleKey}:${p.actionKey}`).sort(),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function listPermissions(_req, res, next) {
  try {
    const perms = await Permission.findAll({
      where: { status: "active" },
      order: [["moduleKey", "ASC"], ["actionKey", "ASC"]],
    });
    return sendOk(res, {
      permissions: perms.map((p) => ({
        id: p.id,
        moduleKey: p.moduleKey,
        actionKey: p.actionKey,
        description: p.description,
        isSensitive: p.isSensitive,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function assignRole(req, res, next) {
  try {
    const { userId, roleSlug } = req.body;
    const targetUser = await User.findByPk(userId);
    if (!targetUser) return next(Errors.notFound("Target user not found."));
    const role = await Role.findOne({ where: { slug: roleSlug, status: "active" } });
    if (!role) return next(Errors.notFound("Role not found."));

    // Prevent non-super-admin privilege escalation
    if (role.slug === "super-admin" && !req.auth.access.roles.includes("super-admin")) {
      return next(Errors.forbidden("Only an active Super Admin / Owner may assign the super-admin role."));
    }

    await withTransaction(async (transaction) => {
      if (targetUser.userType === "customer") {
        await targetUser.update({ userType: "both" }, { transaction });
      }
      const [row] = await UserRole.findOrCreate({
        where: { userId, roleId: role.id },
        defaults: { id: newId(), userId, roleId: role.id, assignedBy: req.auth.user.id, status: "active" },
        transaction,
      });
      if (row.status !== "active") {
        await row.update({ status: "active", assignedBy: req.auth.user.id }, { transaction });
      }
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "rbac.role_assigned",
          entityType: "user_role",
          entityId: row.id,
          requestId: res.locals.requestId,
          after: { userId, roleSlug },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });

    const updatedAccess = await getUserAccessContext(userId);
    return sendOk(res, { userId, roles: updatedAccess.roles });
  } catch (err) {
    return next(err);
  }
}

async function revokeRole(req, res, next) {
  try {
    const { userId, roleSlug } = req.body;
    const role = await Role.findOne({ where: { slug: roleSlug, status: "active" } });
    if (!role) return next(Errors.notFound("Role not found."));

    const mapping = await UserRole.findOne({ where: { userId, roleId: role.id, status: "active" } });
    if (!mapping) return next(Errors.notFound("Active role assignment not found."));

    // Protect final active owner!
    if (role.slug === "super-admin") {
      const remaining = await countActiveSuperAdmins({ excludeUserId: userId });
      if (remaining < 1) {
        return next(Errors.conflict("Cannot remove the final active Super Admin / Owner role."));
      }
    }

    await withTransaction(async (transaction) => {
      await mapping.update({ status: "revoked" }, { transaction });
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "rbac.role_revoked",
          entityType: "user_role",
          entityId: mapping.id,
          requestId: res.locals.requestId,
          before: { userId, roleSlug },
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { revoked: true });
  } catch (err) {
    return next(err);
  }
}

// ---- Business Settings ----
async function listPublicSettings(_req, res, next) {
  try {
    const rows = await BusinessSetting.findAll({
      where: { isPublic: true, isSensitive: false, status: "active" },
      order: [["category", "ASC"], ["settingKey", "ASC"]],
    });
    return sendOk(res, {
      settings: rows.map((s) => ({
        key: s.settingKey,
        category: s.category,
        value: s.valueJson,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function listAdminSettings(req, res, next) {
  try {
    const canSeeSensitive = req.auth.access.sensitiveFlags.canManageSensitiveSettings;
    const rows = await BusinessSetting.findAll({
      where: { status: "active" },
      order: [["category", "ASC"], ["settingKey", "ASC"]],
    });
    return sendOk(res, {
      settings: rows.map((s) => ({
        key: s.settingKey,
        category: s.category,
        value: s.isSensitive && !canSeeSensitive ? "[RESTRICTED]" : s.valueJson,
        isSensitive: s.isSensitive,
        isPublic: s.isPublic,
        description: s.description,
        updatedAt: s.updatedAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateSetting(req, res, next) {
  try {
    const key = req.params.key;
    const row = await BusinessSetting.findOne({ where: { settingKey: key, status: "active" } });
    if (!row) return next(Errors.notFound("Business setting not found."));

    if (row.isSensitive && !req.auth.access.sensitiveFlags.canManageSensitiveSettings) {
      return next(Errors.forbidden("Only Super Admin / Owner may update sensitive business settings."));
    }

    const before = { value: row.valueJson };
    await withTransaction(async (transaction) => {
      await row.update({ valueJson: req.body.value, updatedBy: req.auth.user.id }, { transaction });
      await recordAudit(
        {
          actorUserId: req.auth.user.id,
          actorRole: req.auth.access.roles[0],
          action: "settings.updated",
          entityType: "business_setting",
          entityId: row.settingKey,
          requestId: res.locals.requestId,
          before,
          after: { value: req.body.value },
          reason: req.body.reason || null,
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { key: row.settingKey, value: row.valueJson });
  } catch (err) {
    return next(err);
  }
}

// ---- Append-only Audit Logs ----
async function listAuditLogs(req, res, next) {
  try {
    const { page, limit, sort, entityType, action } = req.query;
    const where = {};
    if (entityType) where.entityType = entityType;
    if (action) where.action = action;

    const { count, rows } = await AuditLog.findAndCountAll({
      where,
      order: [["createdAt", sort.toUpperCase()]],
      limit,
      offset: (page - 1) * limit,
    });

    return sendOk(res, rows, {
      meta: {
        page,
        limit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

// ---- Field-Level Access Preview Endpoints (Phase 2A RBAC Verification) ----
async function getPricingAccessCheck(req, res) {
  const canViewCosts = req.auth.access.sensitiveFlags.canViewCostAndMargins;
  return sendOk(res, {
    canViewCostAndMargins: canViewCosts,
    message: canViewCosts
      ? "Authorized to view cost prices and gross margins (module backend launches in Phase 2B)."
      : "Cost prices and profit margins are restricted for your role.",
  });
}

async function getFinanceAccessCheck(req, res) {
  return sendOk(res, {
    canViewFinancialReports: true,
    message: "Authorized to access financial reports (live ledger backend launches in Phase 2E).",
  });
}

module.exports = {
  getCustomerProfile,
  updateCustomerProfile,
  getMyStaffProfile,
  updateMyStaffProfile,
  listStaff,
  listRoles,
  listPermissions,
  assignRole,
  revokeRole,
  listPublicSettings,
  listAdminSettings,
  updateSetting,
  listAuditLogs,
  getPricingAccessCheck,
  getFinanceAccessCheck,
};
