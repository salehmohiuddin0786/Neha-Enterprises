/**
 * Exact 9 roles, 8 granular actions, module permission grants, and 5 sensitive flags
 * mirrored from the approved frontend `lib/adminConstants.js`.
 */

const ADMIN_ROLES = [
  { slug: "super-admin", name: "Super Admin / Owner", description: "Full configurable ERP & platform ownership access." },
  { slug: "admin", name: "Administrator", description: "Broad day-to-day operational management except role escalation." },
  { slug: "sales", name: "Sales Executive", description: "Retail billing, sales orders, customer lookup and B2B leads." },
  { slug: "inventory", name: "Inventory Manager", description: "Catalogue stock ledger, warehouses, adjustments and purchases." },
  { slug: "orders", name: "Order Manager", description: "Order fulfilment, status transitions, returns and delivery." },
  { slug: "accountant", name: "Accountant", description: "Financial ledgers, pricing costs/margins, tax and refund approvals." },
  { slug: "marketing", name: "Marketing Manager", description: "Website CMS, banners, offers, campaigns and analytics." },
  { slug: "tech", name: "Technical / PC Build Executive", description: "PC Builder slots, compatibility validation, returns inspection." },
  { slug: "support", name: "Customer Support Executive", description: "Support tickets, order lookups and return intake." },
];

const PERMISSION_ACTIONS = [
  "view",
  "create",
  "edit",
  "approve",
  "archive",
  "export",
  "print",
  "manageSettings",
];

const MODULES = [
  "dashboard",
  "products",
  "pricing",
  "inventory",
  "purchases",
  "sales",
  "orders",
  "returns",
  "customers",
  "pcBuilder",
  "b2b",
  "website",
  "finance",
  "reports",
  "support",
  "staff",
  "roles",
  "settings",
  "audit",
];

const SENSITIVE_MODULES = new Set(["finance", "roles", "staff", "audit", "settings"]);

const ALL_ACTIONS = [...PERMISSION_ACTIONS];
const CRUD_NO_SETTINGS = ["view", "create", "edit", "archive", "export", "print"];
const READ_EXPORT = ["view", "export", "print"];

const ROLE_PERMISSION_GRANTS = {
  "super-admin": { "*": ALL_ACTIONS },
  admin: {
    dashboard: READ_EXPORT,
    products: ALL_ACTIONS,
    pricing: ["view", "create", "edit", "approve", "export", "print"],
    inventory: ALL_ACTIONS,
    purchases: ["view", "create", "edit", "approve", "export", "print"],
    sales: ["view", "create", "edit", "export", "print"],
    orders: ALL_ACTIONS,
    returns: ["view", "create", "edit", "approve", "export", "print"],
    customers: ["view", "edit", "export"],
    pcBuilder: ALL_ACTIONS,
    b2b: ["view", "create", "edit", "approve", "export", "print"],
    website: ALL_ACTIONS,
    finance: ["view", "export", "print"],
    reports: READ_EXPORT,
    support: ["view", "create", "edit", "archive"],
    staff: ["view", "create", "edit"],
    settings: ["view", "edit"],
    audit: ["view", "export"],
  },
  sales: {
    dashboard: ["view"],
    products: ["view"],
    pricing: ["view"], // cost/margins masked by SENSITIVE_FLAGS
    sales: ["view", "create", "edit", "print"],
    orders: ["view", "create", "edit", "print"],
    customers: ["view", "create", "edit"],
    b2b: ["view", "create", "edit", "print"],
    pcBuilder: ["view", "create", "edit", "print"],
    reports: ["view"],
  },
  inventory: {
    dashboard: ["view"],
    products: ["view", "create", "edit", "archive"],
    inventory: ["view", "create", "edit", "approve", "export", "print"],
    purchases: ["view", "create", "edit", "print"],
    reports: ["view", "export"],
  },
  orders: {
    dashboard: ["view"],
    orders: ["view", "edit", "approve", "export", "print"],
    returns: ["view", "edit", "approve", "print"],
    customers: ["view"],
    reports: ["view"],
  },
  accountant: {
    dashboard: ["view"],
    pricing: ["view", "export"],
    purchases: ["view", "approve", "export", "print"],
    sales: ["view", "export", "print"],
    returns: ["view", "approve", "export"],
    finance: ALL_ACTIONS,
    reports: READ_EXPORT,
    audit: ["view", "export"],
  },
  marketing: {
    dashboard: ["view"],
    products: ["view"],
    website: CRUD_NO_SETTINGS,
    reports: ["view", "export"],
  },
  tech: {
    dashboard: ["view"],
    products: ["view", "edit"],
    pcBuilder: CRUD_NO_SETTINGS,
    inventory: ["view"],
    orders: ["view", "print"],
    returns: ["view", "edit"],
  },
  support: {
    dashboard: ["view"],
    orders: ["view", "print"],
    returns: ["view", "create", "edit"],
    customers: ["view"],
    support: ["view", "create", "edit", "approve", "archive"],
  },
};

const SENSITIVE_FLAGS = {
  canViewCostAndMargins: ["super-admin", "admin", "accountant"],
  canViewFinancialReports: ["super-admin", "admin", "accountant"],
  canApproveRefunds: ["super-admin", "admin", "accountant"],
  canViewFullCustomerPII: ["super-admin", "admin", "orders"],
  canManageRoles: ["super-admin"],
  canManageSensitiveSettings: ["super-admin"],
};

function hasSensitiveFlag(roleSlugs = [], flagName) {
  const allowed = SENSITIVE_FLAGS[flagName] || [];
  return roleSlugs.some((slug) => allowed.includes(slug));
}

function buildAllPermissionDefinitions() {
  const defs = [];
  for (const moduleKey of MODULES) {
    for (const actionKey of PERMISSION_ACTIONS) {
      defs.push({
        module_key: moduleKey,
        action_key: actionKey,
        description: `${actionKey} access on ${moduleKey}`,
        is_sensitive: SENSITIVE_MODULES.has(moduleKey) || actionKey === "manageSettings" || actionKey === "approve",
      });
    }
  }
  return defs;
}

module.exports = {
  ADMIN_ROLES,
  PERMISSION_ACTIONS,
  MODULES,
  ROLE_PERMISSION_GRANTS,
  SENSITIVE_FLAGS,
  hasSensitiveFlag,
  buildAllPermissionDefinitions,
};
