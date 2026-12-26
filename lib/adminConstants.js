/**
 * Shared constants for Neha Enterprises Phase 1F Admin ERP Portal.
 * Single source of truth for roles, granular permissions, chart of accounts,
 * condition grades, quotation statuses, document sizes and sidebar navigation.
 */

export const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000;

export const ADMIN_ROLES = [
  { id: "super-admin", label: "Super Admin / Owner", short: "Owner" },
  { id: "admin", label: "Administrator", short: "Admin" },
  { id: "sales", label: "Sales Executive", short: "Sales" },
  { id: "inventory", label: "Inventory Manager", short: "Inventory" },
  { id: "orders", label: "Order Manager", short: "Orders" },
  { id: "accountant", label: "Accountant", short: "Finance" },
  { id: "marketing", label: "Marketing Manager", short: "Marketing" },
  { id: "tech", label: "Technical / PC Build Executive", short: "Tech" },
  { id: "support", label: "Customer Support Executive", short: "Support" },
];

export const PERMISSION_ACTIONS = [
  "view",
  "create",
  "edit",
  "approve",
  "archive",
  "export",
  "print",
  "manageSettings",
];

// Granular role matrix (demo UI preview — MUST be enforced server-side in production)
const ALL_ACTIONS = ["view", "create", "edit", "approve", "archive", "export", "print", "manageSettings"];
const CRUD_NO_SETTINGS = ["view", "create", "edit", "archive", "export", "print"];
const READ_EXPORT = ["view", "export", "print"];

export const ROLE_PERMISSIONS = {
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
    pricing: ["view"], // Cost/margin restricted in UI via canViewCostMargins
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

export const SENSITIVE_ACCESS = {
  canViewCostAndMargins: ["super-admin", "admin", "accountant"],
  canViewFinancialReports: ["super-admin", "admin", "accountant"],
  canApproveRefunds: ["super-admin", "admin", "accountant"],
  canViewFullCustomerPII: ["super-admin", "admin", "orders"],
  canManageRoles: ["super-admin"],
};

export const SYNTHETIC_ADMIN_USERS = [
  {
    id: "adm-owner-01",
    name: "Owner Demo (Synthetic)",
    initials: "OD",
    email: "owner.demo@example.invalid",
    role: "super-admin",
    department: "Executive",
    location: "Synthetic Main Showroom",
    status: "Active",
    isSyntheticDemo: true,
  },
  {
    id: "adm-inv-02",
    name: "Inventory Lead (Synthetic)",
    initials: "IL",
    email: "inventory.demo@example.invalid",
    role: "inventory",
    department: "Operations",
    location: "Synthetic Warehouse A",
    status: "Active",
    isSyntheticDemo: true,
  },
  {
    id: "adm-acct-03",
    name: "Accountant Demo (Synthetic)",
    initials: "AC",
    email: "accounts.demo@example.invalid",
    role: "accountant",
    department: "Finance",
    location: "Synthetic Head Office",
    status: "Active",
    isSyntheticDemo: true,
  },
  {
    id: "adm-sales-04",
    name: "Sales Exec (Synthetic)",
    initials: "SE",
    email: "sales.demo@example.invalid",
    role: "sales",
    department: "Retail Sales",
    location: "Synthetic Main Showroom",
    status: "Active",
    isSyntheticDemo: true,
  },
];

export const PRODUCT_CONDITION_TYPES = [
  "Brand New",
  "Open Box",
  "Refurbished",
  "Used",
  "Display Unit",
];

export const CONDITION_GRADES = [
  { grade: "A+", definition: "Draft — Requires owner approval" },
  { grade: "A", definition: "Draft — Requires owner approval" },
  { grade: "B", definition: "Draft — Requires owner approval" },
  { grade: "C", definition: "Draft — Requires owner approval" },
];

export const PRODUCT_STATUSES = ["Draft", "Active", "Inactive", "Archived"];

export const QUOTATION_STATUSES = [
  "Draft",
  "Under review",
  "Approved",
  "Sent preview",
  "Accepted preview",
  "Rejected",
  "Expired",
  "Converted",
];

export const CHART_OF_ACCOUNTS = [
  { code: "1010", name: "Cash", type: "Asset" },
  { code: "1020", name: "Bank", type: "Asset" },
  { code: "1200", name: "Inventory", type: "Asset" },
  { code: "1300", name: "Accounts Receivable", type: "Asset" },
  { code: "1400", name: "Tax Receivable (Input GST)", type: "Asset" },
  { code: "2100", name: "Accounts Payable", type: "Liability" },
  { code: "2200", name: "Tax Payable (Output GST)", type: "Liability" },
  { code: "3000", name: "Capital", type: "Equity" },
  { code: "4000", name: "Sales Revenue", type: "Income" },
  { code: "4100", name: "Sales Returns", type: "Contra-Income" },
  { code: "5000", name: "Cost of Goods Sold (COGS)", type: "Expense" },
  { code: "5100", name: "Purchase Returns", type: "Contra-Expense" },
  { code: "6000", name: "Operating Expenses", type: "Expense" },
];

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Salaries",
  "Transportation",
  "Marketing",
  "Packaging",
  "Maintenance",
  "Internet",
  "Other Operating Expenses",
];

export const PRINT_FORMATS = [
  { id: "a4", label: "A4 (210×297mm)" },
  { id: "a5", label: "A5 (148×210mm)" },
  { id: "thermal-58", label: "58mm Thermal" },
  { id: "thermal-80", label: "80mm Thermal" },
];

export const ADMIN_NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: "LayoutDashboard" },
      { label: "Reports & Analytics", href: "/admin/reports", icon: "BarChart3" },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: "History" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { label: "All Products", href: "/admin/products", icon: "Package" },
      { label: "Categories", href: "/admin/categories", icon: "FolderTree" },
      { label: "Brands", href: "/admin/brands", icon: "Tag" },
      { label: "Pricing & Margins", href: "/admin/pricing", icon: "IndianRupee" },
      { label: "Import / Export", href: "/admin/products/import-export", icon: "FileSpreadsheet" },
      { label: "Media Library", href: "/admin/media", icon: "Image" },
    ],
  },
  {
    title: "Inventory & Supply",
    items: [
      { label: "Inventory Hub", href: "/admin/inventory", icon: "Boxes" },
      { label: "Stock Movements", href: "/admin/inventory/movements", icon: "ArrowLeftRight" },
      { label: "Locations & Warehouses", href: "/admin/locations", icon: "Warehouse" },
      { label: "Suppliers", href: "/admin/suppliers", icon: "Truck" },
      { label: "Purchases & POs", href: "/admin/purchases", icon: "ClipboardList" },
    ],
  },
  {
    title: "Sales & Fulfilment",
    items: [
      { label: "Orders", href: "/admin/orders", icon: "ShoppingCart" },
      { label: "Sales & Billing", href: "/admin/sales", icon: "Receipt" },
      { label: "Retail POS", href: "/admin/pos", icon: "Calculator" },
      { label: "Delivery & Install", href: "/admin/delivery", icon: "MapPin" },
      { label: "Returns & Refunds", href: "/admin/returns", icon: "RotateCcw" },
      { label: "Customers", href: "/admin/customers", icon: "Users" },
    ],
  },
  {
    title: "PC Lab & B2B",
    items: [
      { label: "PC Builder Admin", href: "/admin/pc-builder", icon: "Cpu" },
      { label: "Business Enquiries", href: "/admin/business-enquiries", icon: "Building2" },
      { label: "Quotations", href: "/admin/quotations", icon: "FileText" },
    ],
  },
  {
    title: "Website & Growth",
    items: [
      { label: "Website CMS", href: "/admin/website", icon: "Globe" },
      { label: "Advertisements", href: "/admin/advertisements", icon: "Megaphone" },
      { label: "Offers & Coupons", href: "/admin/offers", icon: "Percent" },
      { label: "Support Tickets", href: "/admin/support", icon: "LifeBuoy" },
      { label: "Notifications", href: "/admin/notifications", icon: "Bell" },
    ],
  },
  {
    title: "Finance & Admin",
    items: [
      { label: "Finance & Ledger", href: "/admin/finance", icon: "Landmark" },
      { label: "Expenses", href: "/admin/expenses", icon: "Wallet" },
      { label: "GST & Tax Config", href: "/admin/tax-settings", icon: "Scale" },
      { label: "Print Documents", href: "/admin/documents", icon: "Printer" },
      { label: "Staff & Roles", href: "/admin/staff", icon: "ShieldCheck" },
      { label: "Business Settings", href: "/admin/settings", icon: "Settings" },
    ],
  },
];
