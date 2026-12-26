"use strict";

const TABLE_OPTS = {
  engine: "InnoDB",
  charset: "utf8mb4",
  collate: "utf8mb4_0900_ai_ci",
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const dt = () => ({ type: Sequelize.DATE(3), allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP(3)") });
    const dtNull = () => ({ type: Sequelize.DATE(3), allowNull: true });
    const uuidPk = () => ({ type: Sequelize.CHAR(36), primaryKey: true, allowNull: false });

    // 1. users (unified identity for customers, staff, and dual-role users)
    await queryInterface.createTable(
      "users",
      {
        id: uuidPk(),
        email: { type: Sequelize.STRING(191), allowNull: true, unique: true },
        mobile: { type: Sequelize.STRING(20), allowNull: true, unique: true },
        password_hash: { type: Sequelize.STRING(255), allowNull: false },
        full_name: { type: Sequelize.STRING(150), allowNull: false },
        user_type: { type: Sequelize.ENUM("customer", "staff", "both"), allowNull: false, defaultValue: "customer" },
        status: {
          type: Sequelize.ENUM("active", "suspended", "pending_verification", "archived"),
          allowNull: false,
          defaultValue: "active",
        },
        email_verified_at: dtNull(),
        mobile_verified_at: dtNull(),
        last_login_at: dtNull(),
        password_changed_at: dtNull(),
        archived_at: dtNull(),
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addIndex("users", ["user_type", "status"], { name: "idx_users_type_status" });

    // 2. customer_profiles
    await queryInterface.createTable(
      "customer_profiles",
      {
        id: uuidPk(),
        user_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          unique: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        preferred_language: { type: Sequelize.STRING(16), allowNull: false, defaultValue: "en" },
        promo_consent: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        customer_group: { type: Sequelize.STRING(50), allowNull: false, defaultValue: "retail" },
        status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );

    // 3. staff_profiles
    await queryInterface.createTable(
      "staff_profiles",
      {
        id: uuidPk(),
        user_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          unique: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        employee_code: { type: Sequelize.STRING(40), allowNull: true, unique: true },
        department: { type: Sequelize.STRING(80), allowNull: true },
        designation: { type: Sequelize.STRING(100), allowNull: true },
        assigned_location: { type: Sequelize.STRING(120), allowNull: true },
        status: { type: Sequelize.ENUM("active", "inactive", "archived"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );

    // 4. roles
    await queryInterface.createTable(
      "roles",
      {
        id: uuidPk(),
        slug: { type: Sequelize.STRING(50), allowNull: false, unique: true },
        name: { type: Sequelize.STRING(100), allowNull: false },
        description: { type: Sequelize.STRING(255), allowNull: true },
        is_system: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );

    // 5. permissions
    await queryInterface.createTable(
      "permissions",
      {
        id: uuidPk(),
        module_key: { type: Sequelize.STRING(60), allowNull: false },
        action_key: { type: Sequelize.STRING(40), allowNull: false },
        description: { type: Sequelize.STRING(255), allowNull: true },
        is_sensitive: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addConstraint("permissions", {
      fields: ["module_key", "action_key"],
      type: "unique",
      name: "uq_permissions_module_action",
    });

    // 6. role_permissions
    await queryInterface.createTable(
      "role_permissions",
      {
        id: uuidPk(),
        role_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          references: { model: "roles", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        permission_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          references: { model: "permissions", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        status: { type: Sequelize.ENUM("active", "revoked"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addConstraint("role_permissions", {
      fields: ["role_id", "permission_id"],
      type: "unique",
      name: "uq_role_permissions_pair",
    });

    // 7. user_roles
    await queryInterface.createTable(
      "user_roles",
      {
        id: uuidPk(),
        user_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        role_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          references: { model: "roles", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        assigned_by: {
          type: Sequelize.CHAR(36),
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        status: { type: Sequelize.ENUM("active", "revoked"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addConstraint("user_roles", {
      fields: ["user_id", "role_id"],
      type: "unique",
      name: "uq_user_roles_pair",
    });

    // 8. auth_sessions (hashed opaque tokens + strict customer/admin context isolation)
    await queryInterface.createTable(
      "auth_sessions",
      {
        id: uuidPk(),
        user_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        context: { type: Sequelize.ENUM("customer", "admin"), allowNull: false },
        token_hash: { type: Sequelize.CHAR(64), allowNull: false, unique: true },
        csrf_token_hash: { type: Sequelize.CHAR(64), allowNull: false },
        ip_address: { type: Sequelize.STRING(64), allowNull: true },
        user_agent: { type: Sequelize.STRING(255), allowNull: true },
        expires_at: { type: Sequelize.DATE(3), allowNull: false },
        last_seen_at: dtNull(),
        revoked_at: dtNull(),
        revoked_reason: { type: Sequelize.STRING(120), allowNull: true },
        status: { type: Sequelize.ENUM("active", "expired", "revoked"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addIndex("auth_sessions", ["user_id", "context", "status"], {
      name: "idx_sessions_user_ctx_status",
    });
    await queryInterface.addIndex("auth_sessions", ["expires_at"], { name: "idx_sessions_expires_at" });

    // 9. password_reset_tokens
    await queryInterface.createTable(
      "password_reset_tokens",
      {
        id: uuidPk(),
        user_id: {
          type: Sequelize.CHAR(36),
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        token_hash: { type: Sequelize.CHAR(64), allowNull: false, unique: true },
        expires_at: { type: Sequelize.DATE(3), allowNull: false },
        consumed_at: dtNull(),
        status: { type: Sequelize.ENUM("active", "consumed", "expired", "revoked"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addIndex("password_reset_tokens", ["user_id", "status"], { name: "idx_reset_user_status" });

    // 10. verification_challenges (mobile OTP / email verification)
    await queryInterface.createTable(
      "verification_challenges",
      {
        id: uuidPk(),
        user_id: {
          type: Sequelize.CHAR(36),
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        channel: { type: Sequelize.ENUM("mobile_otp", "email"), allowNull: false },
        target: { type: Sequelize.STRING(191), allowNull: false },
        purpose: { type: Sequelize.STRING(40), allowNull: false },
        code_hash: { type: Sequelize.CHAR(64), allowNull: false },
        attempts: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        max_attempts: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 3 },
        expires_at: { type: Sequelize.DATE(3), allowNull: false },
        consumed_at: dtNull(),
        status: { type: Sequelize.ENUM("pending", "verified", "expired", "locked"), allowNull: false, defaultValue: "pending" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addIndex("verification_challenges", ["target", "channel", "status"], {
      name: "idx_verify_target_channel_status",
    });

    // 11. business_settings
    await queryInterface.createTable(
      "business_settings",
      {
        id: uuidPk(),
        setting_key: { type: Sequelize.STRING(100), allowNull: false, unique: true },
        category: { type: Sequelize.STRING(50), allowNull: false, defaultValue: "general" },
        value_json: { type: Sequelize.JSON, allowNull: true },
        is_sensitive: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        is_public: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        description: { type: Sequelize.STRING(255), allowNull: true },
        updated_by: {
          type: Sequelize.CHAR(36),
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        status: { type: Sequelize.ENUM("active", "archived"), allowNull: false, defaultValue: "active" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addIndex("business_settings", ["category", "is_public"], { name: "idx_settings_cat_pub" });

    // 12. audit_logs (append-only through normal application interfaces)
    await queryInterface.createTable(
      "audit_logs",
      {
        id: uuidPk(),
        actor_user_id: {
          type: Sequelize.CHAR(36),
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        actor_role: { type: Sequelize.STRING(60), allowNull: true },
        action: { type: Sequelize.STRING(100), allowNull: false },
        entity_type: { type: Sequelize.STRING(80), allowNull: false },
        entity_id: { type: Sequelize.STRING(120), allowNull: true },
        request_id: { type: Sequelize.STRING(80), allowNull: true },
        before_json: { type: Sequelize.JSON, allowNull: true },
        after_json: { type: Sequelize.JSON, allowNull: true },
        reason: { type: Sequelize.STRING(255), allowNull: true },
        result: { type: Sequelize.STRING(40), allowNull: false, defaultValue: "success" },
        ip_address: { type: Sequelize.STRING(64), allowNull: true },
        status: { type: Sequelize.ENUM("recorded"), allowNull: false, defaultValue: "recorded" },
        created_at: dt(),
        updated_at: dt(),
      },
      TABLE_OPTS
    );
    await queryInterface.addIndex("audit_logs", ["entity_type", "entity_id"], { name: "idx_audit_entity" });
    await queryInterface.addIndex("audit_logs", ["actor_user_id", "created_at"], { name: "idx_audit_actor_time" });
    await queryInterface.addIndex("audit_logs", ["created_at"], { name: "idx_audit_created_at" });
  },

  async down() {
    // Non-destructive rollback policy: never drop tables holding business/audit records automatically.
    // To roll back an empty test environment explicitly, use a reviewed manual migration script.
    throw new Error(
      "Automatic destructive down() is disabled by DATABASE_SAFETY_POLICY.md to protect business and audit records."
    );
  },
};
