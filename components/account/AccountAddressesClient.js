"use client";

import { useState } from "react";
import { MapPin, Plus, Trash2, Edit3 } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { validateAddressObject } from "@/lib/checkoutValidation";

const EMPTY = {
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
  addressType: "Home",
};

export function AccountAddressesClient() {
  const {
    accountAddresses,
    saveAccountAddress,
    deleteAccountAddress,
    setDefaultAccountAddress,
  } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const handleSave = (e) => {
    e.preventDefault();
    const res = validateAddressObject(draft);
    setErrors(res.errors);
    if (!res.valid) return;
    saveAccountAddress(draft);
    setDraft(EMPTY);
    setShowForm(false);
  };

  return (
    <AccountShell
      title="Saved Addresses"
      subtitle="Use synthetic addresses only during demonstration. Real addresses must be stored securely on the backend."
    >
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setDraft(EMPTY);
            setErrors({});
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm"
        >
          <Plus className="w-4 h-4" />
          {showForm ? "Close Form" : "Add Synthetic Address"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="rounded-xl bg-surface border border-outline-variant p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-body-sm">
          <div>
            <label className="font-label text-xs block mb-1">Full Name *</label>
            <input type="text" value={draft.fullName} onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.fullName && <p className="text-xs text-error mt-1">{errors.fullName}</p>}
          </div>
          <div>
            <label className="font-label text-xs block mb-1">Mobile *</label>
            <input type="tel" maxLength={10} value={draft.mobile} onChange={(e) => setDraft((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.mobile && <p className="text-xs text-error mt-1">{errors.mobile}</p>}
          </div>
          <div>
            <label className="font-label text-xs block mb-1">House / Flat No. *</label>
            <input type="text" value={draft.houseNo} onChange={(e) => setDraft((p) => ({ ...p, houseNo: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.houseNo && <p className="text-xs text-error mt-1">{errors.houseNo}</p>}
          </div>
          <div>
            <label className="font-label text-xs block mb-1">Street / Locality *</label>
            <input type="text" value={draft.street} onChange={(e) => setDraft((p) => ({ ...p, street: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.street && <p className="text-xs text-error mt-1">{errors.street}</p>}
          </div>
          <div>
            <label className="font-label text-xs block mb-1">PIN Code *</label>
            <input type="text" maxLength={6} value={draft.pincode} onChange={(e) => setDraft((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, "") }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.pincode && <p className="text-xs text-error mt-1">{errors.pincode}</p>}
          </div>
          <div>
            <label className="font-label text-xs block mb-1">City *</label>
            <input type="text" value={draft.city} onChange={(e) => setDraft((p) => ({ ...p, city: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.city && <p className="text-xs text-error mt-1">{errors.city}</p>}
          </div>
          <div>
            <label className="font-label text-xs block mb-1">State *</label>
            <input type="text" value={draft.state} onChange={(e) => setDraft((p) => ({ ...p, state: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
            {errors.state && <p className="text-xs text-error mt-1">{errors.state}</p>}
          </div>
          <div>
            <span className="font-label text-xs block mb-1">Address Type</span>
            <div className="flex gap-2">
              {["Home", "Office", "Other"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, addressType: t }))}
                  className={`flex-1 py-2 rounded-full font-label text-xs border ${draft.addressType === t ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal" : "border-outline-variant"}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 flex gap-2 pt-2">
            <button type="submit" className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm">
              Save Address
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-full border border-outline-variant font-label text-label-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {accountAddresses.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <MapPin className="w-9 h-9 mx-auto text-muted-text mb-2" />
          <p className="font-headline text-headline-sm">No saved synthetic addresses</p>
          <p className="text-xs text-muted-text mt-1">Add a sample address above to test default delivery/billing selection.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {accountAddresses.map((addr) => (
            <div key={addr.id} className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-soft-lavender text-xs font-label">{addr.addressType}</span>
                  {addr.isDefaultDelivery && <span className="px-2 py-0.5 rounded-full bg-tertiary text-[11px] font-label">Default Delivery</span>}
                  {addr.isDefaultBilling && <span className="px-2 py-0.5 rounded-full bg-soft-blue text-[11px] font-label">Default Billing</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label="Edit address" onClick={() => { setDraft(addr); setShowForm(true); }} className="p-1.5 text-muted-text hover:text-on-surface"><Edit3 className="w-4 h-4" /></button>
                  <button type="button" aria-label="Delete address" onClick={() => deleteAccountAddress(addr.id)} className="p-1.5 text-muted-text hover:text-error"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="text-body-sm">
                <p className="font-headline">{addr.fullName}</p>
                <p className="text-muted-text text-xs mt-0.5">
                  {addr.houseNo}, {addr.street}, {addr.city}, {addr.state} — {addr.pincode}
                </p>
                <p className="text-muted-text text-xs">{addr.mobile}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-label pt-1">
                {!addr.isDefaultDelivery && (
                  <button type="button" onClick={() => setDefaultAccountAddress(addr.id, "isDefaultDelivery")} className="underline text-on-surface">
                    Set Default Delivery
                  </button>
                )}
                {!addr.isDefaultBilling && (
                  <button type="button" onClick={() => setDefaultAccountAddress(addr.id, "isDefaultBilling")} className="underline text-muted-text">
                    Set Default Billing
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
