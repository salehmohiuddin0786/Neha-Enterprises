"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldAlert,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Edit3,
  Smartphone,
  CreditCard,
  Building2,
  Banknote,
  CalendarClock,
  Store,
  Wrench,
} from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { LoadingButton } from "@/components/ui/LoadingSystem";
import { calculateOrderBreakdown } from "@/lib/orderCalculationEngine";
import { formatPaiseINR } from "@/lib/money";
import {
  getAvailableDeliveryMethods,
  INSTALLATION_OPTIONS,
  isInstallationEligible,
} from "@/services/deliveryService";
import { getEnabledPaymentMethods } from "@/services/paymentService";
import {
  validateAddressObject,
  validateCustomerStep,
  validateDeliveryStep,
  validatePaymentStep,
  validateReviewStep,
} from "@/lib/checkoutValidation";

const STEPS = [
  { id: 1, label: "Customer" },
  { id: 2, label: "Address" },
  { id: 3, label: "Delivery" },
  { id: 4, label: "Payment" },
  { id: 5, label: "Review" },
];

const PAYMENT_ICONS = {
  upi: Smartphone,
  "credit-card": CreditCard,
  "debit-card": CreditCard,
  "net-banking": Building2,
  cod: Banknote,
  emi: CalendarClock,
  "store-payment": Store,
};

const EMPTY_ADDRESS = {
  fullName: "",
  mobile: "",
  houseNo: "",
  building: "",
  street: "",
  landmark: "",
  pincode: "",
  city: "",
  district: "",
  state: "",
  country: "India",
  addressType: "Home",
};

export function CheckoutPreviewClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyNowMode = searchParams.get("mode") === "buy-now";

  const {
    selectedCartItems,
    buyNowSession,
    demoSession,
    accountAddresses,
    clearBuyNowSession,
    removeCheckedOutItems,
    createDemoOrder,
    showToast,
  } = useStore();

  const checkoutItems = useMemo(() => {
    if (isBuyNowMode && buyNowSession?.items?.length) {
      return buyNowSession.items;
    }
    return selectedCartItems;
  }, [isBuyNowMode, buyNowSession, selectedCartItems]);

  const deliveryMethods = useMemo(
    () => getAvailableDeliveryMethods(checkoutItems),
    [checkoutItems]
  );
  const paymentMethods = useMemo(() => getEnabledPaymentMethods(), []);
  const showInstallation = useMemo(
    () => isInstallationEligible(checkoutItems),
    [checkoutItems]
  );

  const pricing = useMemo(
    () => calculateOrderBreakdown({ items: checkoutItems }),
    [checkoutItems]
  );

  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState({
    fullName: "",
    mobile: "",
    email: "",
    altMobile: "",
  });

  // In-memory only (do NOT persist real customer PII in localStorage by default)
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addressDraft, setAddressDraft] = useState(EMPTY_ADDRESS);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(true);
  const [billingSame, setBillingSame] = useState(true);
  const [billingAddress, setBillingAddress] = useState(EMPTY_ADDRESS);

  const [deliveryMethodId, setDeliveryMethodId] = useState("standard");
  const [installationOption, setInstallationOption] = useState("pending");
  const [paymentMethodId, setPaymentMethodId] = useState("upi");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKeyRef = useRef(`IDEM-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) || null;
  const selectedDelivery =
    deliveryMethods.find((m) => m.id === deliveryMethodId) || deliveryMethods[0] || null;
  const selectedPayment =
    paymentMethods.find((m) => m.id === paymentMethodId) || paymentMethods[0] || null;

  const hasIncompatibleBuild = checkoutItems.some(
    (it) => it.isBuildBundle && it.buildMeta?.status === "Incompatible"
  );

  const saveAddressFromDraft = () => {
    const res = validateAddressObject(addressDraft);
    if (!res.valid) {
      setErrors(res.errors);
      return null;
    }
    setErrors({});
    if (editingAddressId) {
      const updated = { ...addressDraft, id: editingAddressId };
      setAddresses((prev) => prev.map((a) => (a.id === editingAddressId ? updated : a)));
      setSelectedAddressId(editingAddressId);
      setEditingAddressId(null);
      setShowAddressForm(false);
      showToast("Address updated (session only)");
      return updated;
    }
    const created = {
      ...addressDraft,
      id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setAddresses((prev) => [...prev, created]);
    setSelectedAddressId(created.id);
    setShowAddressForm(false);
    setAddressDraft(EMPTY_ADDRESS);
    showToast("Address added (session only)");
    return created;
  };

  const handleNext = () => {
    setErrors({});
    if (step === 1) {
      const r = validateCustomerStep(customer);
      if (!r.valid) {
        setErrors(r.errors);
        return;
      }
      // Pre-fill recipient name/mobile when adding first address
      if (addresses.length === 0 && !addressDraft.fullName) {
        setAddressDraft((prev) => ({
          ...prev,
          fullName: customer.fullName,
          mobile: customer.mobile,
        }));
      }
      setStep(2);
    } else if (step === 2) {
      let activeAddr = selectedAddress;
      if (!activeAddr || showAddressForm) {
        activeAddr = saveAddressFromDraft();
        if (!activeAddr) return;
      }
      if (!billingSame) {
        const billRes = validateAddressObject(billingAddress);
        if (!billRes.valid) {
          setErrors({ billing: "Complete all required billing address fields." });
          return;
        }
      }
      setStep(3);
    } else if (step === 3) {
      const r = validateDeliveryStep({
        deliveryMethodId: selectedDelivery?.id,
        items: checkoutItems,
      });
      if (!r.valid) {
        setErrors(r.errors);
        return;
      }
      setStep(4);
    } else if (step === 4) {
      const r = validatePaymentStep({ paymentMethodId: selectedPayment?.id });
      if (!r.valid) {
        setErrors(r.errors);
        return;
      }
      setStep(5);
    }
  };

  const handlePlaceDemoOrder = () => {
    if (submitting) return;
    const r = validateReviewStep({
      termsAccepted,
      items: checkoutItems,
      hasIncompatibleBuild,
      hasMissingEssentialPrice: pricing.hasMissingPrice,
    });
    if (!r.valid) {
      setErrors(r.errors);
      showToast("Resolve highlighted review checks before continuing");
      return;
    }

    setSubmitting(true);
    const order = createDemoOrder({
      items: checkoutItems,
      pricing,
      deliveryMethod: selectedDelivery
        ? { id: selectedDelivery.id, label: selectedDelivery.label }
        : null,
      installationOption: showInstallation ? installationOption : "not-required",
      paymentMethod: selectedPayment
        ? { id: selectedPayment.id, label: selectedPayment.label }
        : null,
      addressSummary: selectedAddress,
      isBuyNow: isBuyNowMode,
      idempotencyKey: idempotencyKeyRef.current,
    });

    if (isBuyNowMode) {
      clearBuyNowSession();
    } else {
      removeCheckedOutItems(checkoutItems.map((it) => it.cartKey || it.id));
    }

    router.push(`/order-success/${order.reference}`);
  };

  if (checkoutItems.length === 0) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10">
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream">
            No items selected for checkout
          </h1>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-2">
            Select items in your cart or use Buy Now on a product page to preview multi-step checkout.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link
              href="/cart"
              className="px-6 py-3 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md"
            >
              Return to Cart
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
            >
              Browse Products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        {isBuyNowMode && buyNowSession?.returnHref ? (
          <Link href={buyNowSession.returnHref} className="hover:text-on-surface">
            Back to Product
          </Link>
        ) : (
          <Link href="/cart" className="hover:text-on-surface">Cart</Link>
        )}
        <span>/</span>
        <span className="text-on-surface">Demo Checkout</span>
      </nav>

      {/* Prominent Demo Banner */}
      <div className="rounded-xl bg-warm-cream border border-primary/50 p-4 flex items-start gap-3 mb-6">
        <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="text-body-sm">
          <p className="font-headline text-headline-sm text-on-warm-cream">
            {isBuyNowMode ? "Buy Now — " : ""}Demonstration Checkout (No Real Payments)
          </p>
          <p className="text-on-warm-cream/85 mt-0.5">
            Personal details and addresses stay in session memory only (never stored in localStorage by default). No card numbers, CVV, UPI PINs, OTPs or live orders are created.
          </p>
        </div>
      </div>

      {/* Progress Indicator (Desktop full + Mobile compact) */}
      <ol className="hidden md:grid grid-cols-5 gap-2 mb-6" aria-label="Checkout steps">
        {STEPS.map((s) => {
          const done = step > s.id;
          const active = step === s.id;
          return (
            <li
              key={s.id}
              className={`rounded-full px-4 py-2.5 flex items-center justify-center gap-2 font-label text-label-sm border ${
                active
                  ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                  : done
                  ? "bg-tertiary text-on-tertiary border-deep-charcoal/20"
                  : "bg-surface text-muted-text border-outline-variant"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-surface/20 flex items-center justify-center text-xs">
                {done ? <Check className="w-3.5 h-3.5" /> : s.id}
              </span>
              <span>{s.label}</span>
            </li>
          );
        })}
      </ol>
      <div className="md:hidden mb-5 rounded-xl bg-deep-charcoal text-on-deep-charcoal px-4 py-3 flex items-center justify-between text-label-sm font-label">
        <span>Step {step} of {STEPS.length}: {STEPS[step - 1].label}</span>
        <span>{Math.round((step / STEPS.length) * 100)}%</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Step 1: Customer Information */}
          {step === 1 && (
            <section className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <h1 className="font-headline text-headline-md">1. Customer Information</h1>
                {demoSession ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCustomer((p) => ({
                        ...p,
                        fullName: demoSession.profile.displayName,
                        mobile: demoSession.profile.mobile,
                        email: demoSession.profile.email,
                      }))
                    }
                    className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-xs"
                  >
                    Use {demoSession.profile.displayName.replace(" (Synthetic)", "")}
                  </button>
                ) : (
                  <Link
                    href="/login?next=/checkout"
                    className="px-3 py-1 rounded-full bg-soft-lavender text-on-soft-lavender font-label text-xs underline"
                  >
                    Sign in for Demo Account Checkout
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="chk-name" className="font-label text-label-sm block mb-1">Full Name *</label>
                  <input
                    id="chk-name"
                    type="text"
                    value={customer.fullName}
                    onChange={(e) => setCustomer((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
                  />
                  {errors.fullName && <p className="text-xs text-error mt-1">{errors.fullName}</p>}
                </div>
                <div>
                  <label htmlFor="chk-mobile" className="font-label text-label-sm block mb-1">Mobile Number *</label>
                  <input
                    id="chk-mobile"
                    type="tel"
                    maxLength={10}
                    placeholder="10-digit Indian mobile"
                    value={customer.mobile}
                    onChange={(e) => setCustomer((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
                    className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
                  />
                  {errors.mobile && <p className="text-xs text-error mt-1">{errors.mobile}</p>}
                </div>
                <div>
                  <label htmlFor="chk-email" className="font-label text-label-sm block mb-1">Email Address *</label>
                  <input
                    id="chk-email"
                    type="email"
                    placeholder="synthetic@example.com"
                    value={customer.email}
                    onChange={(e) => setCustomer((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
                  />
                  {errors.email && <p className="text-xs text-error mt-1">{errors.email}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="chk-alt-mobile" className="font-label text-label-sm block mb-1">Alternate Mobile (Optional)</label>
                  <input
                    id="chk-alt-mobile"
                    type="tel"
                    maxLength={10}
                    value={customer.altMobile}
                    onChange={(e) => setCustomer((p) => ({ ...p, altMobile: e.target.value.replace(/\D/g, "") }))}
                    className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
                  />
                  {errors.altMobile && <p className="text-xs text-error mt-1">{errors.altMobile}</p>}
                </div>
              </div>
            </section>
          )}

          {/* Step 2: Delivery & Billing Address */}
          {step === 2 && (
            <section className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h1 className="font-headline text-headline-md">2. Delivery Address</h1>
                {!showAddressForm && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddressId(null);
                      setAddressDraft({ ...EMPTY_ADDRESS, fullName: customer.fullName, mobile: customer.mobile });
                      setShowAddressForm(true);
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-deep-charcoal font-label text-label-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                )}
              </div>

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <div
                        key={addr.id}
                        className={`rounded-DEFAULT border p-4 cursor-pointer ${
                          active ? "bg-warm-cream border-deep-charcoal" : "border-outline-variant"
                        }`}
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          setShowAddressForm(false);
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-surface font-label text-label-sm">
                            {addr.addressType}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Edit address"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingAddressId(addr.id);
                                setAddressDraft(addr);
                                setShowAddressForm(true);
                              }}
                              className="p-1 text-muted-text hover:text-on-surface"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete address"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
                                if (selectedAddressId === addr.id) setSelectedAddressId(null);
                              }}
                              className="p-1 text-muted-text hover:text-error"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="font-headline text-label-lg mt-2">{addr.fullName}</p>
                        <p className="font-body text-xs text-muted-text mt-0.5">
                          {addr.houseNo}, {addr.street}, {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {showAddressForm && accountAddresses?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-label text-muted-text">Saved synthetic addresses:</span>
                  {accountAddresses.map((sa) => (
                    <button
                      key={sa.id}
                      type="button"
                      onClick={() => setAddressDraft({ ...EMPTY_ADDRESS, ...sa })}
                      className="px-3 py-1 rounded-full bg-soft-blue border border-outline-variant font-label"
                    >
                      Use {sa.addressType} ({sa.pincode})
                    </button>
                  ))}
                </div>
              )}
              {showAddressForm && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-outline-variant pt-4">
                  <div>
                    <label htmlFor="addr-name" className="font-label text-label-sm block mb-1">Full Name *</label>
                    <input id="addr-name" type="text" value={addressDraft.fullName} onChange={(e) => setAddressDraft((p) => ({ ...p, fullName: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.fullName && <p className="text-xs text-error mt-1">{errors.fullName}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-mobile" className="font-label text-label-sm block mb-1">Mobile *</label>
                    <input id="addr-mobile" type="tel" maxLength={10} value={addressDraft.mobile} onChange={(e) => setAddressDraft((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.mobile && <p className="text-xs text-error mt-1">{errors.mobile}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-house" className="font-label text-label-sm block mb-1">House / Flat No. *</label>
                    <input id="addr-house" type="text" value={addressDraft.houseNo} onChange={(e) => setAddressDraft((p) => ({ ...p, houseNo: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.houseNo && <p className="text-xs text-error mt-1">{errors.houseNo}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-building" className="font-label text-label-sm block mb-1">Building / Apartment</label>
                    <input id="addr-building" type="text" value={addressDraft.building} onChange={(e) => setAddressDraft((p) => ({ ...p, building: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="addr-street" className="font-label text-label-sm block mb-1">Street / Locality *</label>
                    <input id="addr-street" type="text" value={addressDraft.street} onChange={(e) => setAddressDraft((p) => ({ ...p, street: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.street && <p className="text-xs text-error mt-1">{errors.street}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-landmark" className="font-label text-label-sm block mb-1">Landmark</label>
                    <input id="addr-landmark" type="text" value={addressDraft.landmark} onChange={(e) => setAddressDraft((p) => ({ ...p, landmark: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                  </div>
                  <div>
                    <label htmlFor="addr-pin" className="font-label text-label-sm block mb-1">PIN Code *</label>
                    <input id="addr-pin" type="text" maxLength={6} value={addressDraft.pincode} onChange={(e) => setAddressDraft((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, "") }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.pincode && <p className="text-xs text-error mt-1">{errors.pincode}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-city" className="font-label text-label-sm block mb-1">City *</label>
                    <input id="addr-city" type="text" value={addressDraft.city} onChange={(e) => setAddressDraft((p) => ({ ...p, city: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.city && <p className="text-xs text-error mt-1">{errors.city}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-district" className="font-label text-label-sm block mb-1">District</label>
                    <input id="addr-district" type="text" value={addressDraft.district} onChange={(e) => setAddressDraft((p) => ({ ...p, district: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                  </div>
                  <div>
                    <label htmlFor="addr-state" className="font-label text-label-sm block mb-1">State *</label>
                    <input id="addr-state" type="text" value={addressDraft.state} onChange={(e) => setAddressDraft((p) => ({ ...p, state: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0" />
                    {errors.state && <p className="text-xs text-error mt-1">{errors.state}</p>}
                  </div>
                  <div>
                    <span className="font-label text-label-sm block mb-1">Address Type</span>
                    <div className="flex gap-2">
                      {["Home", "Office", "Other"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setAddressDraft((p) => ({ ...p, addressType: t }))}
                          className={`flex-1 py-2 rounded-full font-label text-label-sm border ${
                            addressDraft.addressType === t
                              ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                              : "border-outline-variant"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="border-t border-outline-variant pt-4 flex flex-col gap-3">
                <label className="inline-flex items-center gap-2 font-label text-label-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={billingSame}
                    onChange={(e) => setBillingSame(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  Billing address same as delivery address
                </label>
                {!billingSame && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-DEFAULT bg-surface-container">
                    <input type="text" placeholder="Billing Name *" value={billingAddress.fullName} onChange={(e) => setBillingAddress((p) => ({ ...p, fullName: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
                    <input type="tel" maxLength={10} placeholder="Billing Mobile *" value={billingAddress.mobile} onChange={(e) => setBillingAddress((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
                    <input type="text" placeholder="House / Flat *" value={billingAddress.houseNo} onChange={(e) => setBillingAddress((p) => ({ ...p, houseNo: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
                    <input type="text" placeholder="Street / Locality *" value={billingAddress.street} onChange={(e) => setBillingAddress((p) => ({ ...p, street: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
                    <input type="text" maxLength={6} placeholder="PIN Code *" value={billingAddress.pincode} onChange={(e) => setBillingAddress((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, "") }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
                    <input type="text" placeholder="City *" value={billingAddress.city} onChange={(e) => setBillingAddress((p) => ({ ...p, city: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
                    <input type="text" placeholder="State *" value={billingAddress.state} onChange={(e) => setBillingAddress((p) => ({ ...p, state: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm sm:col-span-2" />
                    {errors.billing && <p className="text-xs text-error sm:col-span-2">{errors.billing}</p>}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Step 3: Delivery & Installation */}
          {step === 3 && (
            <section className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6 flex flex-col gap-6">
              <div>
                <h1 className="font-headline text-headline-md mb-1">3. Delivery Method (Demo)</h1>
                <p className="font-body text-body-sm text-muted-text mb-4">
                  Delivery charges, dates, serviceable PIN codes and store addresses are not invented — all remain pending confirmation.
                </p>
                <div className="flex flex-col gap-2.5">
                  {deliveryMethods.map((m) => (
                    <label
                      key={m.id}
                      className={`rounded-DEFAULT border p-4 cursor-pointer flex items-start gap-3 ${
                        deliveryMethodId === m.id
                          ? "bg-soft-lavender/45 border-deep-charcoal"
                          : "border-outline-variant"
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        checked={deliveryMethodId === m.id}
                        onChange={() => setDeliveryMethodId(m.id)}
                        className="mt-1 text-primary focus:ring-primary"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-headline text-label-lg">{m.label}</span>
                          <span className="font-mono text-xs text-muted-text">
                            Fee: Pending confirmation
                          </span>
                        </div>
                        <p className="font-body text-xs text-muted-text mt-0.5">{m.description}</p>
                        <p className="font-label text-[11px] text-on-surface mt-1">{m.etaLabel}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {showInstallation && (
                <div className="border-t border-outline-variant pt-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Wrench className="w-4 h-4 text-primary" />
                    <h2 className="font-headline text-headline-sm">
                      Optional Appliance / PC Installation
                    </h2>
                  </div>
                  <div className="flex flex-col gap-2">
                    {INSTALLATION_OPTIONS.map((opt) => (
                      <label
                        key={opt.id}
                        className={`rounded-DEFAULT border p-3.5 cursor-pointer flex items-start gap-3 ${
                          installationOption === opt.id
                            ? "bg-warm-cream border-deep-charcoal"
                            : "border-outline-variant"
                        }`}
                      >
                        <input
                          type="radio"
                          name="installation"
                          checked={installationOption === opt.id}
                          onChange={() => setInstallationOption(opt.id)}
                          className="mt-1 text-primary focus:ring-primary"
                        />
                        <div>
                          <span className="font-label text-label-md block">{opt.label}</span>
                          <span className="font-body text-xs text-muted-text">{opt.description}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Step 4: Payment Method Preview */}
          {step === 4 && (
            <section className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6">
              <h1 className="font-headline text-headline-md mb-1">4. Payment Method (Preview Only)</h1>
              <p className="font-body text-body-sm text-muted-text mb-4">
                No card numbers, CVV, UPI PINs, OTPs, banking credentials or QR codes are collected in Phase 1D.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paymentMethods.map((pm) => {
                  const Icon = PAYMENT_ICONS[pm.id] || CreditCard;
                  const active = paymentMethodId === pm.id;
                  return (
                    <label
                      key={pm.id}
                      className={`rounded-DEFAULT border p-4 cursor-pointer flex items-start gap-3 ${
                        active ? "bg-warm-cream border-deep-charcoal" : "border-outline-variant"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={active}
                        onChange={() => setPaymentMethodId(pm.id)}
                        className="mt-1 text-primary focus:ring-primary"
                      />
                      <Icon className="w-5 h-5 shrink-0 mt-0.5 text-on-surface" />
                      <div>
                        <span className="font-headline text-label-lg block">{pm.label}</span>
                        <span className="font-body text-xs text-muted-text">{pm.description}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* Step 5: Final Order Review */}
          {step === 5 && (
            <section className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6 flex flex-col gap-5">
              <h1 className="font-headline text-headline-md">5. Review Demo Order</h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
                <div className="rounded-DEFAULT bg-surface-container p-4 border border-outline-variant">
                  <div className="flex justify-between mb-1">
                    <span className="font-label text-label-sm text-muted-text">CUSTOMER</span>
                    <button type="button" onClick={() => setStep(1)} className="text-primary font-label text-xs underline">Edit</button>
                  </div>
                  <p className="font-headline">{customer.fullName}</p>
                  <p className="text-muted-text">{customer.mobile} · {customer.email}</p>
                </div>

                <div className="rounded-DEFAULT bg-surface-container p-4 border border-outline-variant">
                  <div className="flex justify-between mb-1">
                    <span className="font-label text-label-sm text-muted-text">DELIVERY ADDRESS</span>
                    <button type="button" onClick={() => setStep(2)} className="text-primary font-label text-xs underline">Edit</button>
                  </div>
                  {selectedAddress && (
                    <p className="text-on-surface">
                      {selectedAddress.houseNo}, {selectedAddress.street}, {selectedAddress.city}, {selectedAddress.state} — {selectedAddress.pincode}
                    </p>
                  )}
                </div>

                <div className="rounded-DEFAULT bg-surface-container p-4 border border-outline-variant">
                  <div className="flex justify-between mb-1">
                    <span className="font-label text-label-sm text-muted-text">DELIVERY &amp; INSTALL</span>
                    <button type="button" onClick={() => setStep(3)} className="text-primary font-label text-xs underline">Edit</button>
                  </div>
                  <p className="font-headline">{selectedDelivery?.label}</p>
                  {showInstallation && (
                    <p className="text-xs text-muted-text mt-0.5">
                      Installation: {INSTALLATION_OPTIONS.find((o) => o.id === installationOption)?.label}
                    </p>
                  )}
                </div>

                <div className="rounded-DEFAULT bg-surface-container p-4 border border-outline-variant">
                  <div className="flex justify-between mb-1">
                    <span className="font-label text-label-sm text-muted-text">PAYMENT PREVIEW</span>
                    <button type="button" onClick={() => setStep(4)} className="text-primary font-label text-xs underline">Edit</button>
                  </div>
                  <p className="font-headline">{selectedPayment?.label}</p>
                  <p className="text-xs text-muted-text">Preview only — no payment collected</p>
                </div>
              </div>

              <label className="rounded-DEFAULT bg-warm-cream border border-primary/40 p-4 flex items-start gap-2.5 cursor-pointer text-body-sm">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <span>
                  I understand this is a <strong>demonstration order</strong>. No payment will be collected and no commercial order will be placed.
                </span>
              </label>
              {errors.termsAccepted && <p className="text-xs text-error">{errors.termsAccepted}</p>}
              {errors.build && <p className="text-xs text-error">{errors.build}</p>}
            </section>
          )}

          {/* Step Controls */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-outline-variant font-label text-label-md disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>

            {step < 5 ? (
              <button
                type="button"
                data-testid="checkout-continue"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-7 py-3 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <LoadingButton
                data-testid="place-demo-order"
                loading={submitting}
                loadingLabel="Creating Demo Order..."
                onClick={handlePlaceDemoOrder}
                className="px-7 py-3 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90"
              >
                Place Demo Order
              </LoadingButton>
            )}
          </div>
        </div>

        {/* Sticky Order Summary */}
        <aside className="lg:col-span-4 rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4 lg:sticky lg:top-32">
          <h2 className="font-headline text-headline-md">
            Order Summary ({pricing.itemCount})
          </h2>
          <ul className="flex flex-col gap-2.5 border-b border-outline-variant pb-4 text-body-sm">
            {checkoutItems.map((it) => (
              <li key={it.cartKey || it.id} className="flex items-start justify-between gap-2">
                <span className="min-w-0">
                  <span className="block font-label truncate">{it.quantity}× {it.name}</span>
                  {it.variantLabel && (
                    <span className="text-xs text-muted-text">{it.variantLabel}</span>
                  )}
                </span>
                <span className="font-mono tabular-nums shrink-0">
                  {formatPaiseINR(Math.round(it.price * 100) * it.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2 text-body-sm">
            <div className="flex justify-between">
              <span className="text-muted-text">Sample Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatPaiseINR(pricing.merchandiseSubtotalPaise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-text">Delivery Charges</span>
              <span className="text-muted-text">Pending confirmation</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-text">Installation</span>
              <span className="text-muted-text">Pending confirmation</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-text">Taxes</span>
              <span className="text-muted-text">Pending confirmation</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-outline-variant font-headline text-headline-sm">
              <span>Est. Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatPaiseINR(pricing.grandTotalPaise)}
              </span>
            </div>
          </div>
          <p className="font-body text-xs text-muted-text">{pricing.chargesStatus}</p>
        </aside>
      </div>
    </div>
  );
}
