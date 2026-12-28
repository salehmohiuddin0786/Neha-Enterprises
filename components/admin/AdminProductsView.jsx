"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Upload, Download } from "lucide-react";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import {
  ConfirmationDialog,
  FilterBar,
  FormSection,
  ImagePicker,
  SearchInput,
  StatusBadge,
} from "./AdminPrimitives";
import { useAdmin } from "./AdminProvider";
import { CATEGORIES } from "@/data/categories";
import { PRODUCT_CONDITION_TYPES, PRODUCT_STATUSES } from "@/lib/adminConstants";
import { formatINR } from "@/lib/format";
import { toCsvString, validateBulkImportRows } from "@/services/adminStoreService";

export function AdminProductsListView({ statusFilter = "all" }) {
  const { allAdminProducts, updateProduct } = useAdmin();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [archiveTarget, setArchiveTarget] = useState(null);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return allAdminProducts.filter((p) => {
      if (statusFilter !== "all" && String(p.status).toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (cat !== "all" && p.categorySlug !== cat) return false;
      if (query && !`${p.title} ${p.sku} ${p.brand}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [allAdminProducts, q, cat, statusFilter]);

  const handleExport = () => {
    const csv = toCsvString(["sku", "title", "brand", "category", "price", "status"], filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "neha-demo-products.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title={statusFilter === "all" ? "Products Catalogue" : `${statusFilter} Products`}
      subtitle="Changes sync locally with the storefront service layer. Referenced products are archived — never permanently deleted."
      actions={
        <>
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-outline-variant bg-surface font-label text-xs">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <Link href="/admin/products/import-export" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-outline-variant bg-surface font-label text-xs">
            <Upload className="w-3.5 h-3.5" /> Import / Export
          </Link>
          <Link href="/admin/products/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-xs">
            <Plus className="w-3.5 h-3.5" /> New Product
          </Link>
        </>
      }
    >
      <FilterBar>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Search name, SKU, brand..." />
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-full border border-outline-variant bg-surface px-3 py-1.5 text-xs">
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-1.5 text-xs font-label">
          <Link href="/admin/products" className="px-2.5 py-1 rounded-full bg-surface-container">All</Link>
          <Link href="/admin/products/drafts" className="px-2.5 py-1 rounded-full bg-surface-container">Drafts</Link>
          <Link href="/admin/products/archived" className="px-2.5 py-1 rounded-full bg-surface-container">Archived</Link>
        </div>
      </FilterBar>

      <DataTable
        rows={filtered}
        columns={[
          { key: "sku", label: "SKU", sortable: true, render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
          {
            key: "title",
            label: "Product",
            sortable: true,
            render: (r) => (
              <div className="flex items-center gap-2.5">
                <img src={r.image} alt={r.title} className="w-10 h-10 rounded-sm object-cover shrink-0 bg-surface-container" />
                <div className="min-w-0">
                  <Link href={`/admin/products/${r.id}`} className="font-headline text-xs hover:text-primary">{r.title}</Link>
                  <p className="text-[11px] text-muted-text">{r.brand} · {r.category}</p>
                </div>
              </div>
            ),
          },
          { key: "price", label: "Price (Demo)", sortable: true, render: (r) => <span className="font-mono tabular-nums">{formatINR(r.price)}</span> },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            label: "Actions",
            render: (r) => (
              <div className="flex gap-2 text-xs font-label">
                <Link href={`/admin/products/${r.id}/edit`} className="underline">Edit</Link>
                {r.status !== "Archived" && (
                  <button type="button" onClick={() => setArchiveTarget(r)} className="text-error underline">Archive</button>
                )}
              </div>
            ),
          },
        ]}
      />

      <ConfirmationDialog
        open={Boolean(archiveTarget)}
        title="Archive Product?"
        message={`"${archiveTarget?.title}" will be archived instead of permanently deleted to preserve order and audit history.`}
        confirmLabel="Archive Product"
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => {
          updateProduct(archiveTarget.id, { status: "Archived" }, "Archived via Admin Products");
          setArchiveTarget(null);
        }}
      />
    </AdminShell>
  );
}

export function AdminProductFormView({ productId = null }) {
  const router = useRouter();
  const { allAdminProducts, createProduct, updateProduct } = useAdmin();
  const existing = productId ? allAdminProducts.find((p) => p.id === productId) : null;

  const [form, setForm] = useState({
    title: existing?.title || "",
    sku: existing?.sku || "",
    barcode: existing?.barcode || "",
    brand: existing?.brand || "",
    categorySlug: existing?.categorySlug || "mobiles",
    condition: existing?.condition || PRODUCT_CONDITION_TYPES[0],
    price: existing?.price ?? "",
    mrp: existing?.mrp ?? "",
    slug: existing?.slug || "",
    status: existing?.status || "Draft",
    image: existing?.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
    shortDesc: existing?.specs || "",
    seoTitle: existing?.seoTitle || "",
  });
  const [errors, setErrors] = useState([]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cat = CATEGORIES.find((c) => c.slug === form.categorySlug);
    const payload = {
      ...form,
      category: cat?.name || "Mobiles",
      price: Number(form.price) || 0,
      mrp: form.mrp ? Number(form.mrp) : null,
      specs: form.shortDesc,
    };
    if (existing) {
      updateProduct(existing.id, payload, "Form edit");
      router.push(`/admin/products/${existing.id}`);
    } else {
      const res = createProduct(payload);
      if (!res.ok) {
        setErrors(res.errors);
        return;
      }
      router.push("/admin/products");
    }
  };

  return (
    <AdminShell title={existing ? `Edit: ${existing.title}` : "New Product"} subtitle="Validates duplicate SKU, barcode and URL slug before saving locally.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-4xl">
        {errors.length > 0 && (
          <div className="rounded-xl bg-error/10 border border-error p-4 text-xs text-error">
            {errors.map((err) => <p key={err}>• {err}</p>)}
          </div>
        )}
        <FormSection title="Core Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-body-sm">
            <input type="text" required placeholder="Product Name *" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 sm:col-span-2" />
            <input type="text" required placeholder="SKU *" value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <input type="text" placeholder="Barcode" value={form.barcode} onChange={(e) => setForm((p) => ({ ...p, barcode: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <input type="text" placeholder="Brand" value={form.brand} onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2" />
            <input type="text" required placeholder="URL Slug *" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <select value={form.categorySlug} onChange={(e) => setForm((p) => ({ ...p, categorySlug: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
              {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
            <select value={form.condition} onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
              {PRODUCT_CONDITION_TYPES.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
            </select>
            <input type="number" min={0} required placeholder="Sample Selling Price (₹) *" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <input type="number" min={0} placeholder="MRP (₹ optional)" value={form.mrp} onChange={(e) => setForm((p) => ({ ...p, mrp: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
              {PRODUCT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
            <ImagePicker value={form.image} onChange={(img) => setForm((p) => ({ ...p, image: img }))} />
            <textarea rows={2} placeholder="Short specs / highlights" value={form.shortDesc} onChange={(e) => setForm((p) => ({ ...p, shortDesc: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 sm:col-span-2" />
            <input type="text" placeholder="SEO Title (optional)" value={form.seoTitle} onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 sm:col-span-2" />
          </div>
        </FormSection>
        <div className="flex gap-2">
          <button type="submit" className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm">Save Product (Demo)</button>
          <Link href="/admin/products" className="px-5 py-2.5 rounded-full border border-outline-variant font-label text-sm">Cancel</Link>
        </div>
      </form>
    </AdminShell>
  );
}

export function AdminProductDetailView({ productId }) {
  const { allAdminProducts } = useAdmin();
  const product = allAdminProducts.find((p) => p.id === productId);
  if (!product) {
    return <AdminShell title="Product not found"><Link href="/admin/products" className="underline text-sm">← Back to Products</Link></AdminShell>;
  }
  return (
    <AdminShell
      title={product.title}
      subtitle={`SKU: ${product.sku} · Slug: ${product.slug}`}
      actions={
        <Link href={`/admin/products/${product.id}/edit`} className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-xs">Edit Product</Link>
      }
    >
      <div className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col sm:flex-row gap-6">
        <img src={product.image} alt={product.title} className="w-40 h-40 rounded-lg object-cover shrink-0" />
        <div className="flex flex-col gap-2 text-body-sm">
          <StatusBadge status={product.status} />
          <p><strong>Brand:</strong> {product.brand}</p>
          <p><strong>Category:</strong> {product.category}</p>
          <p><strong>Sample Price:</strong> {formatINR(product.price)}</p>
          <p><strong>Highlights:</strong> {product.specs}</p>
          <Link href={`/products/${product.slug}`} className="text-primary underline text-xs font-label mt-1">Open Storefront Preview →</Link>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminImportExportView() {
  const { allAdminProducts } = useAdmin();
  const [validation, setValidation] = useState(null);

  const downloadTemplate = () => {
    const csv = toCsvString(["sku", "barcode", "title", "brand", "category", "price", "mrp"], []);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "neha-blank-product-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const runSyntheticTest = () => {
    const existingSkus = allAdminProducts.map((p) => p.sku);
    setValidation(
      validateBulkImportRows(
        [
          { sku: "SYNTH-001", barcode: "890001", title: "Synthetic Sample Item", price: 1499 },
          { sku: "SYNTH-001", barcode: "890002", title: "Duplicate SKU Row", price: 1999 },
        ],
        existingSkus
      )
    );
  };

  return (
    <AdminShell title="Bulk Product Import / Export" subtitle="Zero supplier Excel catalogues imported. Invalid rows never partially corrupt existing data.">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <FormSection title="Blank Template & Full Export">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadTemplate} className="px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs">Download Blank CSV Template</button>
            <button type="button" onClick={runSyntheticTest} className="px-4 py-2 rounded-full border border-primary text-primary font-label text-xs">Run Synthetic Validation Preview</button>
          </div>
          {validation && (
            <div className="rounded-DEFAULT bg-surface-container border border-outline-variant p-4 text-xs">
              <p><strong>Valid rows:</strong> {validation.validCount} · <strong>Errors blocked:</strong> {validation.errorCount}</p>
              {validation.errors.map((err) => (
                <p key={err.lineNo} className="text-error mt-1">Line {err.lineNo}: {err.reason}</p>
              ))}
            </div>
          )}
        </FormSection>
        <FormSection title="Import Preview Pipeline">
          <p className="text-xs text-muted-text">Column mapping, CSV/XLSX parsing, atomic upsert and full server-side rollback require backend ingestion APIs.</p>
        </FormSection>
      </div>
    </AdminShell>
  );
}
