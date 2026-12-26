/**
 * Configurable Delivery & Appliance Installation Service Layer.
 *
 * STRICT RULE: Never invent delivery charges, delivery dates, serviceable PIN codes,
 * free shipping commitments, store locations, or installation fees.
 * All charges stay `null` ("Pending confirmation") unless explicitly configured.
 */

export const DELIVERY_METHODS = [
  {
    id: "standard",
    label: "Standard Delivery",
    enabled: true,
    chargePaise: null,
    etaLabel: "Timeline pending confirmation",
    description: "Demo preview option — courier, fee & ETA confirmed after backend integration.",
    restrictedCategories: [],
  },
  {
    id: "express",
    label: "Express Delivery",
    enabled: true,
    chargePaise: null,
    etaLabel: "Timeline pending confirmation",
    description: "Demo preview option — express availability depends on backend PIN verification.",
    restrictedCategories: ["home-appliances"],
  },
  {
    id: "store-pickup",
    label: "Store Pickup",
    enabled: true,
    chargePaise: null,
    etaLabel: "Store location pending confirmation",
    description: "Demo preview option — official store address & pickup hours to be published.",
    restrictedCategories: [],
  },
  {
    id: "scheduled",
    label: "Scheduled Delivery",
    enabled: true,
    chargePaise: null,
    etaLabel: "Slot booking pending backend setup",
    description: "Demo preview option — choose a delivery window once scheduling API is active.",
    restrictedCategories: [],
  },
  {
    id: "large-appliance",
    label: "Large Appliance Delivery",
    enabled: true,
    chargePaise: null,
    etaLabel: "Coordination pending confirmation",
    description: "Dedicated handling option prepared for refrigerators, ACs, washers & large TVs.",
    allowedOnlyCategories: ["home-appliances", "tvs-and-audio"],
  },
];

export const INSTALLATION_ELIGIBLE_SUBCATEGORIES = [
  "air-conditioners",
  "refrigerators",
  "washing-machines",
  "smart-tvs",
  "led-tvs",
  "desktop-computers",
  "custom-pcs",
];

export const INSTALLATION_OPTIONS = [
  {
    id: "not-required",
    label: "Installation not required",
    description: "Customer will handle setup independently.",
    chargePaise: null,
  },
  {
    id: "required",
    label: "Installation required",
    description: "Request installation coordination — availability & fee pending confirmation.",
    chargePaise: null,
  },
  {
    id: "pending",
    label: "Decide later / Pending confirmation",
    description: "Confirm installation requirement with support before dispatch.",
    chargePaise: null,
  },
];

export function getAvailableDeliveryMethods(items = []) {
  const categories = new Set(
    items.map((it) => it.categorySlug).filter(Boolean)
  );
  return DELIVERY_METHODS.filter((method) => {
    if (!method.enabled) return false;
    if (
      Array.isArray(method.allowedOnlyCategories) &&
      method.allowedOnlyCategories.length > 0 &&
      categories.size > 0
    ) {
      const hasMatch = method.allowedOnlyCategories.some((c) => categories.has(c));
      if (!hasMatch) return false;
    }
    if (
      Array.isArray(method.restrictedCategories) &&
      method.restrictedCategories.length > 0 &&
      items.length > 0
    ) {
      const hasRestricted = method.restrictedCategories.some((c) => categories.has(c));
      if (hasRestricted) return false;
    }
    return true;
  });
}

export function isInstallationEligible(items = []) {
  return items.some((it) => {
    if (it.isBuildBundle) return true;
    const sub = String(it.subcategorySlug || "").toLowerCase();
    const title = String(it.name || it.title || "").toLowerCase();
    if (INSTALLATION_ELIGIBLE_SUBCATEGORIES.includes(sub)) return true;
    return /air conditioner|split ac|refrigerator|washing machine|smart tv|custom pc/.test(title);
  });
}
