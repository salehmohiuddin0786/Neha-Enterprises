"use strict";

const { newId } = require("../src/utils/crypto");
const {
  ADMIN_ROLES,
  PERMISSION_ACTIONS,
  ROLE_PERMISSION_GRANTS,
  buildAllPermissionDefinitions,
} = require("../src/permissions/rbacConstants");

const INITIAL_SETTINGS = [
  { key: "business.name", category: "identity", value: "Neha Enterprises (Placeholder — owner confirmation pending)", isSensitive: false, isPublic: true, desc: "Public display business name" },
  { key: "business.tagline", category: "identity", value: "Everything Tech. Anything Possible.", isSensitive: false, isPublic: true, desc: "Approved storefront tagline" },
  { key: "business.logo_url", category: "identity", value: null, isSensitive: false, isPublic: true, desc: "Official logo asset path" },
  { key: "business.address", category: "contact", value: null, isSensitive: false, isPublic: true, desc: "Registered office / showroom address (unset)" },
  { key: "business.contact_phone", category: "contact", value: null, isSensitive: false, isPublic: true, desc: "Official support phone (unset)" },
  { key: "business.contact_email", category: "contact", value: null, isSensitive: false, isPublic: true, desc: "Official support email (unset)" },
  { key: "business.gstin", category: "tax", value: null, isSensitive: true, isPublic: false, desc: "GSTIN (unset — CA/owner approval required)" },
  { key: "business.currency", category: "finance", value: "INR", isSensitive: false, isPublic: true, desc: "Base currency code" },
  { key: "business.timezone", category: "general", value: "Asia/Kolkata", isSensitive: false, isPublic: true, desc: "Business display timezone" },
  { key: "business.financial_year", category: "finance", value: "2026-27", isSensitive: true, isPublic: false, desc: "Active financial year label" },
  { key: "business.operating_hours", category: "contact", value: null, isSensitive: false, isPublic: true, desc: "Operating hours (unset)" },
  { key: "storefront.status", category: "storefront", value: "development", isSensitive: false, isPublic: true, desc: "Storefront mode (development/live/maintenance)" },
  { key: "numbering.prefixes", category: "operations", value: { order: "NEHA-", po: "PO-", quote: "QT-", invoice: "INV-" }, isSensitive: true, isPublic: false, desc: "Document numbering prefixes" },
  { key: "features.flags", category: "operations", value: { pcBuilder: true, demoPaymentsOnly: true, externalNotifications: false, googleOauth: false }, isSensitive: true, isPublic: false, desc: "Platform feature flags" },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const seq = queryInterface.sequelize;
    const now = new Date();

    // 1. Seed 9 roles idempotently
    for (const r of ADMIN_ROLES) {
      const [existing] = await seq.query("SELECT id FROM roles WHERE slug = ? LIMIT 1", {
        replacements: [r.slug],
      });
      if (existing.length === 0) {
        await queryInterface.bulkInsert("roles", [
          {
            id: newId(),
            slug: r.slug,
            name: r.name,
            description: r.description,
            is_system: true,
            status: "active",
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    // 2. Seed granular permissions (19 modules × 8 actions = 152) idempotently
    const permDefs = buildAllPermissionDefinitions();
    for (const p of permDefs) {
      const [existing] = await seq.query(
        "SELECT id FROM permissions WHERE module_key = ? AND action_key = ? LIMIT 1",
        { replacements: [p.module_key, p.action_key] }
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert("permissions", [
          {
            id: newId(),
            module_key: p.module_key,
            action_key: p.action_key,
            description: p.description,
            is_sensitive: p.is_sensitive,
            status: "active",
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    // 3. Map role_permissions idempotently
    const [allRoles] = await seq.query("SELECT id, slug FROM roles");
    const [allPerms] = await seq.query("SELECT id, module_key, action_key FROM permissions");
    const roleMap = Object.fromEntries(allRoles.map((r) => [r.slug, r.id]));
    const permMap = Object.fromEntries(allPerms.map((p) => [`${p.module_key}:${p.action_key}`, p.id]));

    for (const [roleSlug, grants] of Object.entries(ROLE_PERMISSION_GRANTS)) {
      const roleId = roleMap[roleSlug];
      if (!roleId) continue;

      let targetPermIds = [];
      if (grants["*"]) {
        targetPermIds = allPerms
          .filter((p) => grants["*"].includes(p.action_key))
          .map((p) => p.id);
      } else {
        for (const [modKey, actions] of Object.entries(grants)) {
          for (const act of actions) {
            if (PERMISSION_ACTIONS.includes(act) && permMap[`${modKey}:${act}`]) {
              targetPermIds.push(permMap[`${modKey}:${act}`]);
            }
          }
        }
      }

      for (const permId of targetPermIds) {
        const [existing] = await seq.query(
          "SELECT id FROM role_permissions WHERE role_id = ? AND permission_id = ? LIMIT 1",
          { replacements: [roleId, permId] }
        );
        if (existing.length === 0) {
          await queryInterface.bulkInsert("role_permissions", [
            { id: newId(), role_id: roleId, permission_id: permId, status: "active", created_at: now, updated_at: now },
          ]);
        }
      }
    }

    // 4. Seed required business_settings definitions idempotently (no fictional business PII)
    for (const s of INITIAL_SETTINGS) {
      const [existing] = await seq.query(
        "SELECT id FROM business_settings WHERE setting_key = ? LIMIT 1",
        { replacements: [s.key] }
      );
      if (existing.length === 0) {
        await queryInterface.bulkInsert("business_settings", [
          {
            id: newId(),
            setting_key: s.key,
            category: s.category,
            value_json: JSON.stringify(s.value),
            is_sensitive: s.isSensitive,
            is_public: s.isPublic,
            description: s.desc,
            updated_by: null,
            status: "active",
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }
  },

  async down() {
    // Non-destructive seed policy: do not wipe configured roles/permissions/settings automatically.
    return Promise.resolve();
  },
};
