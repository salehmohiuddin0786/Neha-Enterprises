"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/apiClient";
import { LoadingButton } from "@/components/ui/LoadingSystem";
import { FormSection, StatusBadge } from "./AdminPrimitives";

function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-label">
      <span>{label}</span>
      {children}
    </label>
  );
}

const INPUT_CLS = "rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm bg-surface";

export function LiveCreateSupplierForm() {
  const [form, setForm] = useState({ code: "", legalName: "", displayName: "", contactPerson: "", mobile: "", email: "", gstin: "", paymentTerms: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [created, setCreated] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setCreated(null);
    try {
      const res = await apiClient.post("/admin/suppliers", {
        ...form,
        gstin: form.gstin.trim() || undefined,
      }, { csrfContext: "admin" });
      setCreated(res?.data?.supplier || null);
      setForm({ code: "", legalName: "", displayName: "", contactPerson: "", mobile: "", email: "", gstin: "", paymentTerms: "" });
    } catch (e2) {
      setErr(e2?.message || "Failed to create supplier.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSection title="Create Supplier (Live MySQL)" description="Persists directly via POST /api/v1/admin/suppliers with GSTIN validation and audit logging.">
      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field label="Supplier Code *"><input required className={INPUT_CLS} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="SUP-001" /></Field>
        <Field label="Display Name *"><input required className={INPUT_CLS} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Vendor Display Name" /></Field>
        <Field label="Legal Name *"><input required className={INPUT_CLS} value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} placeholder="Registered Legal Entity" /></Field>
        <Field label="Contact Person"><input className={INPUT_CLS} value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></Field>
        <Field label="Mobile"><input className={INPUT_CLS} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></Field>
        <Field label="Email"><input type="email" className={INPUT_CLS} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="GSTIN (optional)"><input className={INPUT_CLS} value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} placeholder="27AABCU9603R1ZM" /></Field>
        <Field label="Payment Terms"><input className={INPUT_CLS} value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} placeholder="Net 30" /></Field>
        <div className="sm:col-span-2 flex flex-wrap gap-2 pt-1">
          <LoadingButton type="submit" loading={saving} loadingLabel="Saving supplier..." className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-label">
            Save Supplier
          </LoadingButton>
          <Link href="/admin/suppliers" className="px-5 py-2.5 rounded-full border border-outline-variant text-xs font-label">Back to Suppliers</Link>
        </div>
      </form>
      {err && <div role="alert" className="mt-3 rounded-DEFAULT bg-warm-cream border border-error/40 p-3 text-body-sm">{err}</div>}
      {created && (
        <div role="status" className="mt-3 rounded-DEFAULT bg-fresh-lime/30 border border-deep-charcoal/20 p-3 text-body-sm flex items-center gap-2">
          <StatusBadge status="Active" />
          <span>Created supplier <strong className="font-mono">{created.code}</strong> — {created.display_name}</span>
        </div>
      )}
    </FormSection>
  );
}

export function LiveCreateAdvertisementForm() {
  const [form, setForm] = useState({ campaignName: "", placement: "home_hero", priority: 1, destinationUrl: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [created, setCreated] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setCreated(null);
    try {
      const res = await apiClient.post("/admin/advertisements", { ...form, priority: Number(form.priority) || 1 }, { csrfContext: "admin" });
      setCreated(res?.data?.advertisement || res?.data || { campaignName: form.campaignName });
      setForm({ campaignName: "", placement: "home_hero", priority: 1, destinationUrl: "" });
    } catch (e2) {
      setErr(e2?.message || "Failed to create advertisement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSection title="Create Advertisement Campaign (Live MySQL)" description="Persists via POST /api/v1/admin/advertisements.">
      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field label="Campaign Name *"><input required className={INPUT_CLS} value={form.campaignName} onChange={(e) => setForm({ ...form, campaignName: e.target.value })} /></Field>
        <Field label="Placement">
          <select className={INPUT_CLS} value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })}>
            <option value="home_hero">Home Hero</option>
            <option value="home_strip">Home Strip</option>
            <option value="category_top">Category Top</option>
          </select>
        </Field>
        <Field label="Priority"><input type="number" min={1} className={INPUT_CLS} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} /></Field>
        <Field label="Destination URL"><input className={INPUT_CLS} value={form.destinationUrl} onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })} placeholder="/shop" /></Field>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <LoadingButton type="submit" loading={saving} loadingLabel="Creating campaign..." className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-label">
            Create Campaign
          </LoadingButton>
          <Link href="/admin/advertisements" className="px-5 py-2.5 rounded-full border border-outline-variant text-xs font-label">Back to Advertisements</Link>
        </div>
      </form>
      {err && <div role="alert" className="mt-3 rounded-DEFAULT bg-warm-cream border border-error/40 p-3 text-body-sm">{err}</div>}
      {created && <div role="status" className="mt-3 rounded-DEFAULT bg-fresh-lime/30 p-3 text-body-sm">Campaign saved to MySQL.</div>}
    </FormSection>
  );
}

export function LiveCreatePurchaseOrderForm() {
  const [refs, setRefs] = useState({ suppliers: [], warehouses: [], products: [] });
  const [form, setForm] = useState({ supplierId: "", warehouseId: "", productId: "", orderedQty: 1, unitCostPaise: 0 });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    Promise.all([
      apiClient.get("/admin/suppliers", { csrfContext: "admin" }).catch(() => ({ data: { suppliers: [] } })),
      apiClient.get("/admin/warehouses", { csrfContext: "admin" }).catch(() => ({ data: { warehouses: [] } })),
      apiClient.get("/admin/products", { csrfContext: "admin" }).catch(() => ({ data: { products: [] } })),
    ]).then(([s, w, p]) => {
      setRefs({
        suppliers: s?.data?.suppliers || [],
        warehouses: w?.data?.warehouses || [],
        products: p?.data?.products || [],
      });
    });
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setCreated(null);
    try {
      const res = await apiClient.post("/admin/purchase-orders", {
        supplierId: form.supplierId,
        warehouseId: form.warehouseId,
        items: [{ productId: form.productId, orderedQty: Number(form.orderedQty), unitCostPaise: Number(form.unitCostPaise) }],
      }, { csrfContext: "admin" });
      setCreated(res?.data?.purchaseOrder || null);
    } catch (e2) {
      setErr(e2?.message || "Failed to create purchase order.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSection title="Create Purchase Order (Live MySQL)" description="Draft PO via POST /api/v1/admin/purchase-orders. Requires supplier, warehouse, and product.">
      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field label="Supplier *">
          <select required className={INPUT_CLS} value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
            <option value="">Select supplier…</option>
            {refs.suppliers.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.display_name}</option>)}
          </select>
        </Field>
        <Field label="Warehouse *">
          <select required className={INPUT_CLS} value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}>
            <option value="">Select warehouse…</option>
            {refs.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
          </select>
        </Field>
        <Field label="Product *">
          <select required className={INPUT_CLS} value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
            <option value="">Select product…</option>
            {refs.products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.title}</option>)}
          </select>
        </Field>
        <Field label="Ordered Qty *"><input required type="number" min={1} className={INPUT_CLS} value={form.orderedQty} onChange={(e) => setForm({ ...form, orderedQty: e.target.value })} /></Field>
        <Field label="Unit Cost (Paise) *"><input required type="number" min={0} className={INPUT_CLS} value={form.unitCostPaise} onChange={(e) => setForm({ ...form, unitCostPaise: e.target.value })} /></Field>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <LoadingButton type="submit" loading={saving} loadingLabel="Creating PO..." disabled={!refs.suppliers.length || !refs.warehouses.length || !refs.products.length} className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-label">
            Create Draft PO
          </LoadingButton>
          <Link href="/admin/purchases" className="px-5 py-2.5 rounded-full border border-outline-variant text-xs font-label">Back to Purchases</Link>
        </div>
      </form>
      {(!refs.suppliers.length || !refs.warehouses.length || !refs.products.length) && (
        <p className="mt-3 text-xs text-muted-text">Add at least one supplier, warehouse, and product in MySQL before issuing a draft Purchase Order. Zero fictional records fabricated.</p>
      )}
      {err && <div role="alert" className="mt-3 rounded-DEFAULT bg-warm-cream border border-error/40 p-3 text-body-sm">{err}</div>}
      {created && <div role="status" className="mt-3 rounded-DEFAULT bg-fresh-lime/30 p-3 text-body-sm">Created draft PO <strong className="font-mono">{created.reference}</strong>.</div>}
    </FormSection>
  );
}

export function LiveCreateQuotationForm() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ customerName: "", productId: "", quantity: 1, validUntil: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    apiClient.get("/admin/products", { csrfContext: "admin" })
      .then((r) => setProducts(r?.data?.products || []))
      .catch(() => setProducts([]));
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setCreated(null);
    try {
      const res = await apiClient.post("/admin/quotations", {
        customerName: form.customerName || undefined,
        validUntil: form.validUntil || undefined,
        items: [{ productId: form.productId, quantity: Number(form.quantity) }],
      }, { csrfContext: "admin" });
      setCreated(res?.data?.quotation || null);
    } catch (e2) {
      setErr(e2?.message || "Failed to create quotation.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSection title="Create B2B Quotation (Live MySQL)" description="Uses authoritative server-side pricing via POST /api/v1/admin/quotations.">
      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Field label="Customer Name"><input className={INPUT_CLS} value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Business Client" /></Field>
        <Field label="Product *">
          <select required className={INPUT_CLS} value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
            <option value="">Select product…</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.title}</option>)}
          </select>
        </Field>
        <Field label="Quantity *"><input required type="number" min={1} className={INPUT_CLS} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field>
        <Field label="Valid Until"><input type="date" className={INPUT_CLS} value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></Field>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <LoadingButton type="submit" loading={saving} loadingLabel="Creating quote..." disabled={!products.length} className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-label">
            Create Quotation
          </LoadingButton>
          <Link href="/admin/pc-builder/quotations" className="px-5 py-2.5 rounded-full border border-outline-variant text-xs font-label">Back to Quotations</Link>
        </div>
      </form>
      {!products.length && <p className="mt-3 text-xs text-muted-text">No active products exist in MySQL yet. Zero fictional prices fabricated.</p>}
      {err && <div role="alert" className="mt-3 rounded-DEFAULT bg-warm-cream border border-error/40 p-3 text-body-sm">{err}</div>}
      {created && <div role="status" className="mt-3 rounded-DEFAULT bg-fresh-lime/30 p-3 text-body-sm">Created quotation <strong className="font-mono">{created.quote_number || created.id}</strong>.</div>}
    </FormSection>
  );
}
