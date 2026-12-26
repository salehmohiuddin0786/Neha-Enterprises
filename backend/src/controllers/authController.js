const { Op } = require("sequelize");
const env = require("../config/env");
const { withTransaction } = require("../config/database");
const {
  User,
  CustomerProfile,
  StaffProfile,
  PasswordResetToken,
  AuthSession,
} = require("../models");
const { Errors } = require("../errors/AppError");
const { newId, generateOpaqueToken, hashToken } = require("../utils/crypto");
const { hashPassword, verifyPassword, checkPasswordPolicy } = require("../utils/password");
const { sendOk } = require("../utils/response");
const { sanitizeUser } = require("../utils/sanitizeUser");
const {
  createSession,
  attachSessionCookies,
  clearSessionCookies,
  revokeSessionById,
  revokeAllUserSessions,
} = require("../services/sessionService");
const { getUserAccessContext } = require("../services/rbacService");
const { recordAudit } = require("../services/auditService");
const { sendEmailPreview } = require("../services/providerAdapters");

async function registerCustomer(req, res, next) {
  try {
    const { fullName, email, mobile, password, promoConsent, preferredLanguage } = req.body;
    const normalizedEmail = email ? email.toLowerCase() : null;
    const normalizedMobile = mobile || null;

    const policy = checkPasswordPolicy(password);
    if (!policy.valid) {
      return next(Errors.validation("Password does not meet security policy.", { password: policy.errors.join(" ") }));
    }

    const orConditions = [];
    if (normalizedEmail) orConditions.push({ email: normalizedEmail });
    if (normalizedMobile) orConditions.push({ mobile: normalizedMobile });

    const existing = await User.findOne({ where: { [Op.or]: orConditions } });
    if (existing) {
      return next(Errors.conflict("An account with these details already exists."));
    }

    const passwordHash = await hashPassword(password);

    const created = await withTransaction(async (transaction) => {
      const userId = newId();
      const user = await User.create(
        {
          id: userId,
          fullName,
          email: normalizedEmail,
          mobile: normalizedMobile,
          passwordHash,
          userType: "customer",
          status: "active",
          passwordChangedAt: new Date(),
        },
        { transaction }
      );
      const customerProfile = await CustomerProfile.create(
        {
          id: newId(),
          userId,
          preferredLanguage: preferredLanguage || "en",
          promoConsent: Boolean(promoConsent), // Default false
          customerGroup: "retail",
          status: "active",
        },
        { transaction }
      );
      const sessionBundle = await createSession(
        { userId, context: "customer", ipAddress: req.ip, userAgent: req.headers["user-agent"] },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: userId,
          actorRole: "customer",
          action: "customer.register",
          entityType: "user",
          entityId: userId,
          requestId: res.locals.requestId,
          after: { userType: "customer", promoConsent: Boolean(promoConsent) },
          ipAddress: req.ip,
        },
        { transaction }
      );
      return { user, customerProfile, sessionBundle };
    });

    attachSessionCookies(res, "customer", created.sessionBundle);
    created.user.dataValues.customerProfile = created.customerProfile;
    return sendOk(
      res,
      {
        user: sanitizeUser(created.user),
        session: {
          context: "customer",
          expiresAt: created.sessionBundle.expiresAt,
          csrfToken: created.sessionBundle.rawCsrf,
        },
      },
      { status: 201, message: "Customer account registered." }
    );
  } catch (err) {
    return next(err);
  }
}

async function performLogin(req, res, next, context) {
  try {
    const { identifier, password } = req.body;
    const cleaned = identifier.trim();
    const isEmail = cleaned.includes("@");
    const where = isEmail ? { email: cleaned.toLowerCase() } : { mobile: cleaned };

    const user = await User.scope("withSecret").findOne({
      where,
      include: [
        { model: CustomerProfile, as: "customerProfile" },
        { model: StaffProfile, as: "staffProfile" },
      ],
    });

    // Uniform message to prevent user enumeration
    if (!user || user.status !== "active") {
      return next(Errors.unauthorized("Invalid credentials."));
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await recordAudit({
        actorUserId: user.id,
        actorRole: context,
        action: `${context}.login_failed`,
        entityType: "user",
        entityId: user.id,
        requestId: res.locals.requestId,
        result: "denied",
        ipAddress: req.ip,
      });
      return next(Errors.unauthorized("Invalid credentials."));
    }

    if (context === "admin" && !["staff", "both"].includes(user.userType)) {
      return next(Errors.forbidden("This account is not permitted to sign in to the Admin ERP."));
    }

    const access = await getUserAccessContext(user.id);
    if (context === "admin" && access.roles.length === 0) {
      return next(Errors.forbidden("No active administrative role assigned."));
    }

    const sessionBundle = await withTransaction(async (transaction) => {
      await user.update({ lastLoginAt: new Date() }, { transaction });
      const bundle = await createSession(
        { userId: user.id, context, ipAddress: req.ip, userAgent: req.headers["user-agent"] },
        { transaction }
      );
      await recordAudit(
        {
          actorUserId: user.id,
          actorRole: context === "admin" ? access.roles[0] : "customer",
          action: `${context}.login`,
          entityType: "auth_session",
          entityId: bundle.session.id,
          requestId: res.locals.requestId,
          ipAddress: req.ip,
        },
        { transaction }
      );
      return bundle;
    });

    attachSessionCookies(res, context, sessionBundle);
    return sendOk(res, {
      user: sanitizeUser(user, context === "admin" ? access : null),
      session: {
        context,
        expiresAt: sessionBundle.expiresAt,
        csrfToken: sessionBundle.rawCsrf,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const { context, session, user, access } = req.auth;
    await withTransaction(async (transaction) => {
      await revokeSessionById(session.id, "logout", { transaction });
      await recordAudit(
        {
          actorUserId: user.id,
          actorRole: context === "admin" ? access.roles[0] : "customer",
          action: `${context}.logout`,
          entityType: "auth_session",
          entityId: session.id,
          requestId: res.locals.requestId,
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    clearSessionCookies(res, context);
    return sendOk(res, { loggedOut: true });
  } catch (err) {
    return next(err);
  }
}

async function getCurrentUser(req, res) {
  const { context, user, session, access } = req.auth;
  return sendOk(res, {
    user: sanitizeUser(user, context === "admin" ? access : null),
    session: {
      id: session.id,
      context,
      expiresAt: session.expiresAt,
      lastSeenAt: session.lastSeenAt,
    },
  });
}

async function listMySessions(req, res, next) {
  try {
    const rows = await AuthSession.findAll({
      where: { userId: req.auth.user.id, context: req.auth.context },
      order: [["createdAt", "DESC"]],
      limit: 20,
    });
    return sendOk(res, {
      sessions: rows.map((s) => ({
        id: s.id,
        context: s.context,
        status: s.status,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        expiresAt: s.expiresAt,
        lastSeenAt: s.lastSeenAt,
        isCurrent: s.id === req.auth.session.id,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function revokeMySession(req, res, next) {
  try {
    const target = await AuthSession.findOne({
      where: { id: req.params.id, userId: req.auth.user.id, context: req.auth.context },
    });
    if (!target) return next(Errors.notFound("Session not found."));
    await revokeSessionById(target.id, "user_revoked");
    await recordAudit({
      actorUserId: req.auth.user.id,
      actorRole: req.auth.context === "admin" ? req.auth.access.roles[0] : "customer",
      action: "session.revoke",
      entityType: "auth_session",
      entityId: target.id,
      requestId: res.locals.requestId,
      ipAddress: req.ip,
    });
    if (target.id === req.auth.session.id) {
      clearSessionCookies(res, req.auth.context);
    }
    return sendOk(res, { revoked: true });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const policy = checkPasswordPolicy(newPassword);
    if (!policy.valid) {
      return next(Errors.validation("New password does not meet security policy.", { newPassword: policy.errors.join(" ") }));
    }

    const userWithSecret = await User.scope("withSecret").findByPk(req.auth.user.id);
    const ok = await verifyPassword(currentPassword, userWithSecret.passwordHash);
    if (!ok) {
      return next(Errors.unauthorized("Current password is incorrect."));
    }

    const newHash = await hashPassword(newPassword);
    await withTransaction(async (transaction) => {
      await userWithSecret.update({ passwordHash: newHash, passwordChangedAt: new Date() }, { transaction });
      // Revoke all other sessions in this context after password change
      await revokeAllUserSessions(userWithSecret.id, {
        exceptSessionId: req.auth.session.id,
        reason: "password_changed",
        transaction,
      });
      await recordAudit(
        {
          actorUserId: userWithSecret.id,
          actorRole: req.auth.context === "admin" ? req.auth.access.roles[0] : "customer",
          action: "auth.password_changed",
          entityType: "user",
          entityId: userWithSecret.id,
          requestId: res.locals.requestId,
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { changed: true, otherSessionsRevoked: true });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const cleaned = req.body.identifier.trim();
    const where = cleaned.includes("@") ? { email: cleaned.toLowerCase() } : { mobile: cleaned };
    const user = await User.findOne({ where });
    if (user && user.status === "active") {
      const rawToken = generateOpaqueToken(32);
      await PasswordResetToken.create({
        id: newId(),
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + env.auth.resetTokenTtlMs),
        status: "active",
      });
      await sendEmailPreview({ userId: user.id });
      await recordAudit({
        actorUserId: user.id,
        actorRole: "system",
        action: "auth.password_reset_requested",
        entityType: "user",
        entityId: user.id,
        requestId: res.locals.requestId,
        reason: "External provider disabled in Phase 2A",
        ipAddress: req.ip,
      });
    }
    // Always return generic response to prevent user enumeration
    return sendOk(res, {
      accepted: true,
      note: "If an account matches, a recovery request has been logged. External email/SMS delivery is disabled in Phase 2A.",
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const policy = checkPasswordPolicy(newPassword);
    if (!policy.valid) {
      return next(Errors.validation("Password does not meet security policy.", { newPassword: policy.errors.join(" ") }));
    }
    const tokenHash = hashToken(token);
    const resetRow = await PasswordResetToken.scope("withSecret").findOne({
      where: { tokenHash, status: "active" },
    });
    if (!resetRow || resetRow.expiresAt.getTime() <= Date.now()) {
      return next(Errors.validation("Reset token is invalid or expired."));
    }

    const newHash = await hashPassword(newPassword);
    await withTransaction(async (transaction) => {
      await resetRow.update({ status: "consumed", consumedAt: new Date() }, { transaction });
      await User.update(
        { passwordHash: newHash, passwordChangedAt: new Date() },
        { where: { id: resetRow.userId }, transaction }
      );
      await revokeAllUserSessions(resetRow.userId, { reason: "password_reset", transaction });
      await recordAudit(
        {
          actorUserId: resetRow.userId,
          actorRole: "system",
          action: "auth.password_reset_completed",
          entityType: "user",
          entityId: resetRow.userId,
          requestId: res.locals.requestId,
          ipAddress: req.ip,
        },
        { transaction }
      );
    });
    return sendOk(res, { reset: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registerCustomer,
  loginCustomer: (req, res, next) => performLogin(req, res, next, "customer"),
  loginAdmin: (req, res, next) => performLogin(req, res, next, "admin"),
  logout,
  getCurrentUser,
  listMySessions,
  revokeMySession,
  changePassword,
  forgotPassword,
  resetPassword,
};
