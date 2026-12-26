/**
 * Shared constants for the Neha Enterprises Phase 1E Customer Account Portal.
 *
 * Strictly uses synthetic demo identities — ZERO real passwords or real PII.
 * Promotional consent defaults to FALSE.
 */

export const DEMO_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours demo session

export const SYNTHETIC_DEMO_ACCOUNTS = [
  {
    id: "demo-acct-aarav",
    displayName: "Aarav Demo (Synthetic)",
    initials: "AD",
    email: "aarav.demo@example.invalid",
    mobile: "9000000001",
    emailVerified: false, // Never mark verified without backend verification
    mobileVerified: false,
    preferredLanguage: "en-IN",
    isSyntheticDemo: true,
  },
  {
    id: "demo-acct-meera",
    displayName: "Meera Demo (Synthetic)",
    initials: "MD",
    email: "meera.demo@example.invalid",
    mobile: "9000000002",
    emailVerified: false,
    mobileVerified: false,
    preferredLanguage: "en-IN",
    isSyntheticDemo: true,
  },
];

// Isolated OTP test fixtures (NEVER claim OTP was sent externally)
export const DEMO_OTP_FIXTURES = {
  validCode: "123456",
  expiredCode: "000000",
  resendCooldownSeconds: 30,
  maxAttempts: 3,
};

export const NOTIFICATION_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "orders", label: "Order updates" },
  { id: "delivery", label: "Delivery updates" },
  { id: "returns", label: "Return updates" },
  { id: "refunds", label: "Refund updates" },
  { id: "wishlist", label: "Wishlist price changes" },
  { id: "availability", label: "Product availability" },
  { id: "pc-builds", label: "Saved PC build updates" },
  { id: "offers", label: "Offers & promotions" },
  { id: "support", label: "Support replies" },
  { id: "security", label: "Account security" },
];

export const SUPPORT_CATEGORIES = [
  "Order issue",
  "Delivery issue",
  "Product issue",
  "Installation issue",
  "Payment issue",
  "Return or refund",
  "Warranty",
  "Custom PC support",
  "General enquiry",
];

export const REFUND_STATUSES = [
  "requested",
  "under-review",
  "approved",
  "processing",
  "completed",
  "rejected",
];

export const REFUND_STATUS_LABELS = {
  requested: "Requested",
  "under-review": "Under review",
  approved: "Approved",
  processing: "Processing",
  completed: "Completed",
  rejected: "Rejected",
};

export const ALLOWED_REFUND_TRANSITIONS = {
  requested: ["under-review", "rejected"],
  "under-review": ["approved", "rejected"],
  approved: ["processing"],
  processing: ["completed", "rejected"],
  completed: [],
  rejected: [],
};

export const DEFAULT_CUSTOMER_PREFERENCES = {
  // Essential transactional preferences
  orderUpdates: true,
  emailTransactional: true,
  smsTransactional: false,
  whatsappTransactional: false,
  // Optional promotional consent — OFF by default
  promotionalEmail: false,
  promotionalSms: false,
  promotionalWhatsapp: false,
  preferredLanguage: "en-IN",
  reducedMotion: "system", // "system" | "reduce" | "no-preference"
};

export const SUPPORTED_LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "Hindi (UI Preview)" },
];

export const ACCOUNT_NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/account", icon: "LayoutDashboard" },
      { label: "Profile", href: "/account/profile", icon: "User" },
      { label: "Notifications", href: "/account/notifications", icon: "Bell", showBadge: true },
    ],
  },
  {
    title: "Orders & Shopping",
    items: [
      { label: "My Orders", href: "/account/orders", icon: "Package" },
      { label: "Returns & Replacements", href: "/account/returns", icon: "RotateCcw" },
      { label: "Refunds", href: "/account/refunds", icon: "Wallet" },
      { label: "Wishlist", href: "/account/wishlist", icon: "Heart" },
      { label: "Saved PC Builds", href: "/account/pc-builds", icon: "Cpu" },
      { label: "Recently Viewed", href: "/account/recently-viewed", icon: "Clock" },
      { label: "Saved Addresses", href: "/account/addresses", icon: "MapPin" },
    ],
  },
  {
    title: "Support & Records",
    items: [
      { label: "Documents (Demo)", href: "/account/documents", icon: "FileText" },
      { label: "Business Enquiries", href: "/account/business-enquiries", icon: "Building2" },
      { label: "Support Requests", href: "/account/support", icon: "LifeBuoy" },
      { label: "Security", href: "/account/security", icon: "ShieldCheck" },
      { label: "Preferences", href: "/account/preferences", icon: "SlidersHorizontal" },
    ],
  },
];
