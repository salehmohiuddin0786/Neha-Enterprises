"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, Info } from "lucide-react";
import { useStore } from "@/hooks/useStore";

const TARGET_SEGMENTS = [
  "Offices",
  "Schools",
  "Colleges",
  "Computer Institutes",
  "Retail Shops",
  "Startups",
  "Corporate Businesses",
  "Gaming Centres",
];

const CATEGORY_OPTIONS = [
  "Mobiles & Tablets",
  "Laptops",
  "Desktops & Custom PCs",
  "PC Components",
  "Home Appliances",
  "TVs & Audio",
  "Accessories & Peripherals",
  "Refurbished Electronics",
  "Mixed Bulk Order",
];

export function BusinessEnquiryClient() {
  const { demoSession, recordBusinessEnquiry, showToast } = useStore();
  const [form, setForm] = useState({
    businessName: "",
    segment: "Offices",
    contactPerson: "",
    mobile: "",
    email: "",
    category: "Laptops",
    quantity: "",
    budget: "",
    requirements: "",
  });
  const [errors, setErrors] = useState({});
  const [validated, setValidated] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.businessName.trim()) next.businessName = "Enter business or institution name.";
    if (!form.contactPerson.trim()) next.contactPerson = "Enter contact person name.";
    if (!/^\d{10}$/.test(form.mobile.trim())) next.mobile = "Enter a valid 10-digit mobile number.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address.";
    const qty = Number(form.quantity);
    if (!Number.isFinite(qty) || qty < 1) next.quantity = "Enter a quantity of at least 1.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) {
      setValidated(false);
      showToast("Please complete the required enquiry fields");
      return;
    }
    if (demoSession) {
      recordBusinessEnquiry({
        businessName: form.businessName.trim(),
        segment: form.segment,
        category: form.category,
        quantity: Number(form.quantity),
        budget: form.budget.trim(),
      });
    }
    setValidated(true);
    showToast("Enquiry validated locally — backend submission not yet connected");
  };

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Business &amp; Bulk Enquiry</span>
      </nav>

      <section className="rounded-xl bg-soft-lavender border border-outline-variant p-6 sm:p-10 mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
          <Building2 className="w-3.5 h-3.5" />
          B2B &amp; INSTITUTIONAL
        </span>
        <h1 className="font-display text-display-md-mobile sm:text-display-lg text-on-soft-lavender mt-3">
          Bulk Purchase &amp; Business Enquiries
        </h1>
        <p className="font-body text-body-md sm:text-body-lg text-on-soft-lavender/90 mt-2 max-w-2xl">
          Tailored hardware configurations and quotations for growing teams, labs and retail partners.
        </p>
        <div className="flex flex-wrap gap-2 mt-5">
          {TARGET_SEGMENTS.map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setForm((p) => ({ ...p, segment: seg }))}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
                form.segment === seg
                  ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                  : "bg-surface text-on-surface border-outline-variant"
              }`}
            >
              {seg}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4"
        >
          <div className="rounded-DEFAULT bg-warm-cream border border-primary/40 p-3.5 flex items-start gap-2.5 text-body-sm">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="text-on-warm-cream">
              <strong>Frontend preview form:</strong> Inputs are validated locally in your browser. Enquiries are <strong>not</strong> sent or stored until backend integration is completed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="biz-name" className="font-label text-label-sm block mb-1">
                Business / Institution Name *
              </label>
              <input
                id="biz-name"
                type="text"
                value={form.businessName}
                onChange={update("businessName")}
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
              {errors.businessName && <p className="text-xs text-error mt-1">{errors.businessName}</p>}
            </div>

            <div>
              <label htmlFor="biz-person" className="font-label text-label-sm block mb-1">
                Contact Person *
              </label>
              <input
                id="biz-person"
                type="text"
                value={form.contactPerson}
                onChange={update("contactPerson")}
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
              {errors.contactPerson && <p className="text-xs text-error mt-1">{errors.contactPerson}</p>}
            </div>

            <div>
              <label htmlFor="biz-mobile" className="font-label text-label-sm block mb-1">
                Mobile Number *
              </label>
              <input
                id="biz-mobile"
                type="tel"
                maxLength={10}
                value={form.mobile}
                onChange={update("mobile")}
                placeholder="10-digit number"
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
              {errors.mobile && <p className="text-xs text-error mt-1">{errors.mobile}</p>}
            </div>

            <div>
              <label htmlFor="biz-email" className="font-label text-label-sm block mb-1">
                Email Address *
              </label>
              <input
                id="biz-email"
                type="email"
                value={form.email}
                onChange={update("email")}
                placeholder="procurement@company.example"
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
              {errors.email && <p className="text-xs text-error mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="biz-cat" className="font-label text-label-sm block mb-1">
                Product Category
              </label>
              <select
                id="biz-cat"
                value={form.category}
                onChange={update("category")}
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="biz-qty" className="font-label text-label-sm block mb-1">
                Required Quantity *
              </label>
              <input
                id="biz-qty"
                type="number"
                min={1}
                value={form.quantity}
                onChange={update("quantity")}
                placeholder="e.g. 25"
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
              {errors.quantity && <p className="text-xs text-error mt-1">{errors.quantity}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="biz-budget" className="font-label text-label-sm block mb-1">
                Estimated Budget (Optional, INR)
              </label>
              <input
                id="biz-budget"
                type="text"
                value={form.budget}
                onChange={update("budget")}
                placeholder="e.g. ₹5,00,000 – ₹8,00,000"
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="biz-req" className="font-label text-label-sm block mb-1">
                Custom Requirements
              </label>
              <textarea
                id="biz-req"
                rows={4}
                value={form.requirements}
                onChange={update("requirements")}
                placeholder="Specify desired configurations, delivery timeline or installation needs..."
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-7 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary/90 transition-colors"
            >
              Validate Enquiry Preview
            </button>
            <Link
              href="/build-pc"
              className="px-6 py-3 rounded-full border border-deep-charcoal font-label text-label-md hover:bg-tertiary transition-colors"
            >
              Try PC Builder
            </Link>
          </div>

          {validated && (
            <div className="rounded-DEFAULT bg-tertiary border border-deep-charcoal/20 p-4 flex items-start gap-2.5 text-body-sm text-on-tertiary">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                <strong>Local validation passed.</strong> This enquiry has <strong>not</strong> been transmitted or received because no backend is connected in Phase 1C.
              </p>
            </div>
          )}
        </form>

        <aside className="lg:col-span-4 flex flex-col gap-4">
          <div className="rounded-xl bg-deep-charcoal text-on-deep-charcoal p-6 flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm">Selected Segment</h2>
            <p className="font-display text-headline-md text-tertiary">{form.segment}</p>
            <p className="font-body text-body-sm text-secondary mt-1">
              Official B2B phone, email and quotation SLAs will be published once owner-approved details are configured.
            </p>
          </div>
          <div className="rounded-xl bg-warm-cream border border-outline-variant p-6 text-body-sm">
            <h3 className="font-headline text-headline-sm text-on-warm-cream mb-2">
              Need help right away?
            </h3>
            <p className="text-on-warm-cream/85 mb-3">
              Visit our support and FAQ drafts for upcoming process documentation.
            </p>
            <Link href="/support" className="font-label text-label-md underline">
              Customer Support →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
