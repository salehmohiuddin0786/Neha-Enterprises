/**
 * Pure checkout step validators (Indian mobile & PIN formats).
 */

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PIN_CODE_REGEX = /^\d{6}$/;

export function validateCustomerStep(customer = {}) {
  const errors = {};
  if (!String(customer.fullName || "").trim()) {
    errors.fullName = "Enter full name.";
  }
  const mobile = String(customer.mobile || "").trim();
  if (!INDIAN_MOBILE_REGEX.test(mobile)) {
    errors.mobile = "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
  }
  if (!EMAIL_REGEX.test(String(customer.email || "").trim())) {
    errors.email = "Enter a valid email address.";
  }
  const alt = String(customer.altMobile || "").trim();
  if (alt && !INDIAN_MOBILE_REGEX.test(alt)) {
    errors.altMobile = "Alternate mobile must be a valid 10-digit Indian number.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateAddressObject(addr = {}) {
  const errors = {};
  if (!String(addr.fullName || "").trim()) errors.fullName = "Enter recipient name.";
  if (!INDIAN_MOBILE_REGEX.test(String(addr.mobile || "").trim())) {
    errors.mobile = "Enter a valid 10-digit Indian mobile number.";
  }
  if (!String(addr.houseNo || "").trim()) errors.houseNo = "Enter house or flat number.";
  if (!String(addr.street || "").trim()) errors.street = "Enter street or locality.";
  if (!PIN_CODE_REGEX.test(String(addr.pincode || "").trim())) {
    errors.pincode = "Enter a valid 6-digit PIN code.";
  }
  if (!String(addr.city || "").trim()) errors.city = "Enter city.";
  if (!String(addr.state || "").trim()) errors.state = "Enter state.";
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateDeliveryStep({ deliveryMethodId, items = [] } = {}) {
  const errors = {};
  if (!deliveryMethodId) errors.deliveryMethodId = "Select a delivery method.";
  if (!Array.isArray(items) || items.length === 0) {
    errors.items = "No eligible items selected for checkout.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validatePaymentStep({ paymentMethodId } = {}) {
  const errors = {};
  if (!paymentMethodId) errors.paymentMethodId = "Select a payment preview method.";
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateReviewStep({
  termsAccepted,
  items = [],
  hasIncompatibleBuild = false,
  hasMissingEssentialPrice = false,
} = {}) {
  const errors = {};
  if (!termsAccepted) {
    errors.termsAccepted = "Please acknowledge the demonstration checkout notice.";
  }
  if (items.length === 0) errors.items = "Checkout has no items.";
  if (hasIncompatibleBuild) {
    errors.build = "Resolve incompatible custom PC build before submitting.";
  }
  if (hasMissingEssentialPrice) {
    errors.price = "Essential pricing is missing for one or more items.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
