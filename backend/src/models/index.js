const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    email: { type: DataTypes.STRING(191), allowNull: true, unique: true },
    mobile: { type: DataTypes.STRING(20), allowNull: true, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: "password_hash" },
    fullName: { type: DataTypes.STRING(150), allowNull: false, field: "full_name" },
    userType: { type: DataTypes.ENUM("customer", "staff", "both"), defaultValue: "customer", field: "user_type" },
    status: { type: DataTypes.ENUM("active", "suspended", "pending_verification", "archived"), defaultValue: "active" },
    emailVerifiedAt: { type: DataTypes.DATE(3), allowNull: true, field: "email_verified_at" },
    mobileVerifiedAt: { type: DataTypes.DATE(3), allowNull: true, field: "mobile_verified_at" },
    lastLoginAt: { type: DataTypes.DATE(3), allowNull: true, field: "last_login_at" },
    passwordChangedAt: { type: DataTypes.DATE(3), allowNull: true, field: "password_changed_at" },
    archivedAt: { type: DataTypes.DATE(3), allowNull: true, field: "archived_at" },
  },
  {
    tableName: "users",
    defaultScope: { attributes: { exclude: ["passwordHash"] } },
    scopes: { withSecret: { attributes: {} } },
  }
);

const CustomerProfile = sequelize.define(
  "CustomerProfile",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    userId: { type: DataTypes.CHAR(36), allowNull: false, unique: true, field: "user_id" },
    preferredLanguage: { type: DataTypes.STRING(16), defaultValue: "en", field: "preferred_language" },
    promoConsent: { type: DataTypes.BOOLEAN, defaultValue: false, field: "promo_consent" },
    customerGroup: { type: DataTypes.STRING(50), defaultValue: "retail", field: "customer_group" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "customer_profiles" }
);

const StaffProfile = sequelize.define(
  "StaffProfile",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    userId: { type: DataTypes.CHAR(36), allowNull: false, unique: true, field: "user_id" },
    employeeCode: { type: DataTypes.STRING(40), allowNull: true, unique: true, field: "employee_code" },
    department: { type: DataTypes.STRING(80), allowNull: true },
    designation: { type: DataTypes.STRING(100), allowNull: true },
    assignedLocation: { type: DataTypes.STRING(120), allowNull: true, field: "assigned_location" },
    status: { type: DataTypes.ENUM("active", "inactive", "archived"), defaultValue: "active" },
  },
  { tableName: "staff_profiles" }
);

const Role = sequelize.define(
  "Role",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    slug: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.STRING(255), allowNull: true },
    isSystem: { type: DataTypes.BOOLEAN, defaultValue: true, field: "is_system" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "roles" }
);

const Permission = sequelize.define(
  "Permission",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    moduleKey: { type: DataTypes.STRING(60), allowNull: false, field: "module_key" },
    actionKey: { type: DataTypes.STRING(40), allowNull: false, field: "action_key" },
    description: { type: DataTypes.STRING(255), allowNull: true },
    isSensitive: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_sensitive" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "permissions" }
);

const RolePermission = sequelize.define(
  "RolePermission",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    roleId: { type: DataTypes.CHAR(36), allowNull: false, field: "role_id" },
    permissionId: { type: DataTypes.CHAR(36), allowNull: false, field: "permission_id" },
    status: { type: DataTypes.ENUM("active", "revoked"), defaultValue: "active" },
  },
  { tableName: "role_permissions" }
);

const UserRole = sequelize.define(
  "UserRole",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    userId: { type: DataTypes.CHAR(36), allowNull: false, field: "user_id" },
    roleId: { type: DataTypes.CHAR(36), allowNull: false, field: "role_id" },
    assignedBy: { type: DataTypes.CHAR(36), allowNull: true, field: "assigned_by" },
    status: { type: DataTypes.ENUM("active", "revoked"), defaultValue: "active" },
  },
  { tableName: "user_roles" }
);

const AuthSession = sequelize.define(
  "AuthSession",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    userId: { type: DataTypes.CHAR(36), allowNull: false, field: "user_id" },
    context: { type: DataTypes.ENUM("customer", "admin"), allowNull: false },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: "token_hash" },
    csrfTokenHash: { type: DataTypes.CHAR(64), allowNull: false, field: "csrf_token_hash" },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: "ip_address" },
    userAgent: { type: DataTypes.STRING(255), allowNull: true, field: "user_agent" },
    expiresAt: { type: DataTypes.DATE(3), allowNull: false, field: "expires_at" },
    lastSeenAt: { type: DataTypes.DATE(3), allowNull: true, field: "last_seen_at" },
    revokedAt: { type: DataTypes.DATE(3), allowNull: true, field: "revoked_at" },
    revokedReason: { type: DataTypes.STRING(120), allowNull: true, field: "revoked_reason" },
    status: { type: DataTypes.ENUM("active", "expired", "revoked"), defaultValue: "active" },
  },
  {
    tableName: "auth_sessions",
    defaultScope: { attributes: { exclude: ["tokenHash", "csrfTokenHash"] } },
    scopes: { withSecret: { attributes: {} } },
  }
);

const PasswordResetToken = sequelize.define(
  "PasswordResetToken",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    userId: { type: DataTypes.CHAR(36), allowNull: false, field: "user_id" },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: "token_hash" },
    expiresAt: { type: DataTypes.DATE(3), allowNull: false, field: "expires_at" },
    consumedAt: { type: DataTypes.DATE(3), allowNull: true, field: "consumed_at" },
    status: { type: DataTypes.ENUM("active", "consumed", "expired", "revoked"), defaultValue: "active" },
  },
  {
    tableName: "password_reset_tokens",
    defaultScope: { attributes: { exclude: ["tokenHash"] } },
    scopes: { withSecret: { attributes: {} } },
  }
);

const VerificationChallenge = sequelize.define(
  "VerificationChallenge",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    userId: { type: DataTypes.CHAR(36), allowNull: true, field: "user_id" },
    channel: { type: DataTypes.ENUM("mobile_otp", "email"), allowNull: false },
    target: { type: DataTypes.STRING(191), allowNull: false },
    purpose: { type: DataTypes.STRING(40), allowNull: false },
    codeHash: { type: DataTypes.CHAR(64), allowNull: false, field: "code_hash" },
    attempts: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
    maxAttempts: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 3, field: "max_attempts" },
    expiresAt: { type: DataTypes.DATE(3), allowNull: false, field: "expires_at" },
    consumedAt: { type: DataTypes.DATE(3), allowNull: true, field: "consumed_at" },
    status: { type: DataTypes.ENUM("pending", "verified", "expired", "locked"), defaultValue: "pending" },
  },
  {
    tableName: "verification_challenges",
    defaultScope: { attributes: { exclude: ["codeHash"] } },
    scopes: { withSecret: { attributes: {} } },
  }
);

const BusinessSetting = sequelize.define(
  "BusinessSetting",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    settingKey: { type: DataTypes.STRING(100), allowNull: false, unique: true, field: "setting_key" },
    category: { type: DataTypes.STRING(50), defaultValue: "general" },
    valueJson: { type: DataTypes.JSON, allowNull: true, field: "value_json" },
    isSensitive: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_sensitive" },
    isPublic: { type: DataTypes.BOOLEAN, defaultValue: false, field: "is_public" },
    description: { type: DataTypes.STRING(255), allowNull: true },
    updatedBy: { type: DataTypes.CHAR(36), allowNull: true, field: "updated_by" },
    status: { type: DataTypes.ENUM("active", "archived"), defaultValue: "active" },
  },
  { tableName: "business_settings" }
);

const AuditLog = sequelize.define(
  "AuditLog",
  {
    id: { type: DataTypes.CHAR(36), primaryKey: true },
    actorUserId: { type: DataTypes.CHAR(36), allowNull: true, field: "actor_user_id" },
    actorRole: { type: DataTypes.STRING(60), allowNull: true, field: "actor_role" },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entityType: { type: DataTypes.STRING(80), allowNull: false, field: "entity_type" },
    entityId: { type: DataTypes.STRING(120), allowNull: true, field: "entity_id" },
    requestId: { type: DataTypes.STRING(80), allowNull: true, field: "request_id" },
    beforeJson: { type: DataTypes.JSON, allowNull: true, field: "before_json" },
    afterJson: { type: DataTypes.JSON, allowNull: true, field: "after_json" },
    reason: { type: DataTypes.STRING(255), allowNull: true },
    result: { type: DataTypes.STRING(40), defaultValue: "success" },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: "ip_address" },
    status: { type: DataTypes.ENUM("recorded"), defaultValue: "recorded" },
  },
  { tableName: "audit_logs" }
);

// Associations
User.hasOne(CustomerProfile, { foreignKey: "userId", as: "customerProfile" });
CustomerProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasOne(StaffProfile, { foreignKey: "userId", as: "staffProfile" });
StaffProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

User.belongsToMany(Role, { through: UserRole, foreignKey: "userId", otherKey: "roleId", as: "roles" });
Role.belongsToMany(User, { through: UserRole, foreignKey: "roleId", otherKey: "userId", as: "users" });
User.hasMany(UserRole, { foreignKey: "userId", as: "userRoles" });
UserRole.belongsTo(Role, { foreignKey: "roleId", as: "role" });

Role.belongsToMany(Permission, { through: RolePermission, foreignKey: "roleId", otherKey: "permissionId", as: "permissions" });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: "permissionId", otherKey: "roleId", as: "roles" });

User.hasMany(AuthSession, { foreignKey: "userId", as: "sessions" });
AuthSession.belongsTo(User, { foreignKey: "userId", as: "user" });

module.exports = {
  sequelize,
  User,
  CustomerProfile,
  StaffProfile,
  Role,
  Permission,
  RolePermission,
  UserRole,
  AuthSession,
  PasswordResetToken,
  VerificationChallenge,
  BusinessSetting,
  AuditLog,
};
