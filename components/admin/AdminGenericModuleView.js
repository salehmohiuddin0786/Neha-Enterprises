"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { AuditTimeline, FormSection, StatusBadge } from "./AdminPrimitives";
import { LoadErrorState, TableSkeleton } from "@/components/ui/LoadingSystem";
import { useAdmin } from "./AdminProvider";
import { useStore } from "@/hooks/useStore";
import { apiClient, isBackendAuthEnabled } from "@/lib/apiClient";
import { CATEGORIES, SHOP_BRANDS } from "@/data/categories";
import { ADMIN_ROLES, ROLE_PERMISSIONS, SYNTHETIC_ADMIN_USERS } from "@/lib/adminConstants";
import { PC_BUILD_MODES, PC_COMPONENT_SLOTS } from "@/lib/pcBuilderConstants";
import {
  LiveCreateAdvertisementForm,
  LiveCreatePurchaseOrderForm,
  LiveCreateQuotationForm,
  LiveCreateSupplierForm,
} from "./AdminLiveCreateForms";

export function AdminCategoriesView() {
  return (
    <AdminShell title="Categories & Subcategories" subtitle="Reuses the live storefront taxonomy (9 categories, 50 subcategories) — zero duplication.">
      <DataTable
        rows={CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, subCount: c.subcategories.length, status: "Active" }))}
        columns={[
          { key: "name", label: "Category", sortable: true },
          { key: "slug", label: "Slug", render: (r) => <span className="font-mono text-xs">{r.slug}</span> },
          { key: "subCount", label: "Subcategories" },
          { key: "status", label: "Visibility", render: (r) => <StatusBadge status={r.status} /> },
          { key: "link", label: "Storefront", render: (r) => <Link href={`/categories/${r.slug}`} className="underline text-xs">Preview →</Link> },
        ]}
      />
    </AdminShell>
  );
}

export function AdminBrandsView() {
  return (
    <AdminShell title="Brands" subtitle="Derived directly from the shared storefront brand list.">
      <DataTable
        rows={SHOP_BRANDS.map((name) => ({ id: name, name, status: "Active" }))}
        columns={[
          { key: "name", label: "Brand Name", sortable: true },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </AdminShell>
  );
}

export function AdminRolesView() {
  return (
    <AdminShell title="Roles & Permission Matrix" subtitle="Granular preview across 9 configurable roles. Enforced server-side in production.">
      <DataTable
        rows={ADMIN_ROLES.map((r) => ({
          id: r.id,
          label: r.label,
          modules: r.id === "super-admin" ? "ALL (*)" : Object.keys(ROLE_PERMISSIONS[r.id] || {}).join(", "),
        }))}
        columns={[
          { key: "label", label: "Role", sortable: true },
          { key: "id", label: "Key", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
          { key: "modules", label: "Granted Modules (Preview)" },
        ]}
      />
    </AdminShell>
  );
}

export function AdminStaffView() {
  return (
    <AdminShell title="Staff Directory" subtitle="Synthetic staff identities only — zero real staff credentials persisted.">
      <DataTable
        rows={SYNTHETIC_ADMIN_USERS}
        columns={[
          { key: "name", label: "Staff Name", sortable: true },
          { key: "role", label: "Role", render: (r) => <StatusBadge status={r.role} /> },
          { key: "department", label: "Department" },
          { key: "location", label: "Assigned Location" },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </AdminShell>
  );
}

export function AdminAuditLogsView() {
  const { auditLogs } = useAdmin();
  return (
    <AdminShell title="Audit Logs" subtitle="Tracks local admin mutations without passwords or secrets. Production logs must be immutable backend records.">
      <FormSection title={`Recorded Events (${auditLogs.length})`}>
        <AuditTimeline entries={auditLogs} />
      </FormSection>
    </AdminShell>
  );
}

export function AdminPcBuilderView() {
  return (
    <AdminShell title="PC Builder Administration" subtitle="Reuses the live 15-slot & 10-mode configuration and 16-rule compatibility engine. Test fixtures are never published as commercial items.">
      <FormSection title="Configured Component Slots (15)">
        <DataTable
          rows={PC_COMPONENT_SLOTS}
          columns={[
            { key: "label", label: "Slot" },
            { key: "key", label: "Engine Key", render: (r) => <span className="font-mono text-xs">{r.key}</span> },
            { key: "required", label: "Required", render: (r) => <StatusBadge status={r.required ? "Active" : "Draft"} /> },
            { key: "subcategorySlug", label: "Mapped Subcategory" },
          ]}
        />
      </FormSection>
      <FormSection title="Configured Build Modes (10)">
        <div className="flex flex-wrap gap-2">
          {PC_BUILD_MODES.map((m) => (
            <span key={m.id} className="px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-xs font-label">
              {m.label}
            </span>
          ))}
        </div>
      </FormSection>
    </AdminShell>
  );
}

export function AdminSupportSyncView() {
  const { accountSupportTickets } = useStore();
  return (
    <AdminShell title="Support Ticket Queue" subtitle="Synced with customer portal (/account/support). Zero fabricated replies.">
      <DataTable
        rows={accountSupportTickets}
        emptyTitle="No customer support preview tickets"
        emptyDescription="Submit a preview request from /account/support to watch it sync here."
        columns={[
          { key: "id", label: "Ticket ID", render: (r) => <span className="font-mono">{r.id}</span> },
          { key: "category", label: "Category" },
          { key: "subject", label: "Subject" },
          { key: "status", label: "Status", render: (r) => <StatusBadge status="Pending" /> },
        ]}
      />
    </AdminShell>
  );
}

export function AdminB2bSyncView() {
  const { accountBusinessEnquiries } = useStore();
  const { quotations } = useAdmin();
  return (
    <AdminShell title="B2B Enquiries & Quotations" subtitle="Synced with /business and /account/business-enquiries.">
      <FormSection title={`Business Enquiries (${accountBusinessEnquiries.length})`}>
        <DataTable
          rows={accountBusinessEnquiries}
          emptyTitle="No local B2B enquiries yet"
          columns={[
            { key: "id", label: "Ref", render: (r) => <span className="font-mono">{r.id}</span> },
            { key: "businessName", label: "Business" },
            { key: "category", label: "Category" },
            { key: "quantity", label: "Qty" },
          ]}
        />
      </FormSection>
      <FormSection title={`Quotations (${quotations.length})`}>
        <DataTable
          rows={quotations}
          emptyTitle="No draft quotations created yet"
          columns={[
            { key: "id", label: "Quote ID", render: (r) => <span className="font-mono">{r.id}</span> },
            { key: "customerName", label: "Customer" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </FormSection>
    </AdminShell>
  );
}

export function AdminMediaLibraryView() {
  const assets = [
    { name: "stitch-01-874d5d72d38f.jpg", group: "Stitch V3 Original", path: "/images/stitch/stitch-01-874d5d72d38f.jpg" },
    { name: "stitch-02-dfaa9f5d85d0.jpg", group: "Stitch V3 Original", path: "/images/stitch/stitch-02-dfaa9f5d85d0.jpg" },
    { name: "stitch-03-24cc3a9dca55.jpg", group: "Stitch V3 Original", path: "/images/stitch/stitch-03-24cc3a9dca55.jpg" },
    { name: "stitch-04-d3e3d928c6ba.jpg", group: "Stitch V3 Original", path: "/images/stitch/stitch-04-d3e3d928c6ba.jpg" },
    { name: "air-conditioner.jpg", group: "Generated Replacement", path: "/images/products/air-conditioner.jpg" },
    { name: "chest-freezer.jpg", group: "Generated Replacement", path: "/images/products/chest-freezer.jpg" },
    { name: "gpu.jpg", group: "Generated Replacement", path: "/images/products/gpu.jpg" },
    { name: "headphones.jpg", group: "Generated Replacement", path: "/images/products/headphones.jpg" },
    { name: "keyboard-mouse.jpg", group: "Generated Replacement", path: "/images/products/keyboard-mouse.jpg" },
    { name: "laptop.jpg", group: "Generated Replacement", path: "/images/products/laptop.jpg" },
    { name: "smart-tv.jpg", group: "Generated Replacement", path: "/images/products/smart-tv.jpg" },
    { name: "tablet.jpg", group: "Generated Replacement", path: "/images/products/tablet.jpg" },
    { name: "washing-machine.jpg", group: "Generated Replacement", path: "/images/products/washing-machine.jpg" },
    { name: "image-unavailable.svg", group: "Honest Branded Placeholder", path: "/images/products/image-unavailable.svg" },
  ];
  return (
    <AdminShell title="Media Library" subtitle="14 local static assets (4 authentic Stitch V3 JPEGs + 9 generated replacements + 1 branded placeholder). Zero external uploads.">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {assets.map((a) => (
          <div key={a.path} className="rounded-xl bg-surface border border-outline-variant overflow-hidden">
            <img src={a.path} alt={a.name} className="w-full h-28 object-cover bg-surface-container" />
            <div className="p-2.5 text-[11px]">
              <p className="font-mono truncate">{a.name}</p>
              <p className="text-muted-text truncate">{a.group}</p>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}

export function AdminSettingsView({ section = "Business Settings" }) {
  const { settings, updateSettings } = useAdmin();
  return (
    <AdminShell title={section} subtitle="Owner approval required before publishing official policies or business registration details.">
      <FormSection title="Core Configuration (Local Demo)">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-body-sm">
          <div>
            <label className="font-label text-xs block mb-1">Business Name</label>
            <input type="text" value={settings.businessName} onChange={(e) => updateSettings({ businessName: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
          </div>
          <div>
            <label className="font-label text-xs block mb-1">Low-Stock Threshold</label>
            <input type="number" min={1} value={settings.lowStockThreshold} onChange={(e) => updateSettings({ lowStockThreshold: Number(e.target.value) || 1 })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="font-label text-xs block mb-1">Order Number Prefix</label>
            <input type="text" value={settings.orderPrefix} onChange={(e) => updateSettings({ orderPrefix: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="font-label text-xs block mb-1">Quotation Prefix</label>
            <input type="text" value={settings.quotePrefix} onChange={(e) => updateSettings({ quotePrefix: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
          </div>
        </div>
      </FormSection>
    </AdminShell>
  );
}

// Maps generic admin routes directly to live Phase 2B/2C/2D REST endpoints
const LIVE_ADMIN_ROUTE_MAP = {
  "/admin/attributes": { endpoint: "/admin/attributes", key: "attributes", cols: [{ key: "name", label: "Attribute" }, { key: "slug", label: "Slug" }, { key: "dataType", label: "Type" }, { key: "status", label: "Status" }] },
  "/admin/subcategories": { endpoint: "/admin/categories", key: "categories", cols: [{ key: "name", label: "Name" }, { key: "slug", label: "Slug" }, { key: "status", label: "Status" }] },
  "/admin/suppliers": { endpoint: "/admin/suppliers", key: "suppliers", cols: [{ key: "code", label: "Code" }, { key: "display_name", label: "Supplier" }, { key: "gstin", label: "GSTIN" }, { key: "status", label: "Status" }] },
  "/admin/purchases": { endpoint: "/admin/purchase-orders", key: "purchaseOrders", cols: [{ key: "reference", label: "PO Ref" }, { key: "supplier_name", label: "Supplier" }, { key: "warehouse_name", label: "Warehouse" }, { key: "status", label: "Status" }] },
  "/admin/purchase-orders": { endpoint: "/admin/purchase-orders", key: "purchaseOrders", cols: [{ key: "reference", label: "PO Ref" }, { key: "supplier_name", label: "Supplier" }, { key: "warehouse_name", label: "Warehouse" }, { key: "status", label: "Status" }] },
  "/admin/inventory/serial-numbers": { endpoint: "/admin/inventory/serials", key: "serials", cols: [{ key: "serialMasked", label: "Serial (Masked)" }, { key: "imei1Masked", label: "IMEI (Masked)" }, { key: "inspectionStatus", label: "Inspection" }, { key: "deviceStatus", label: "Status" }] },
  "/admin/inventory/stock-count": { endpoint: "/admin/inventory/balances", key: "balances", cols: [{ key: "product_sku", label: "SKU" }, { key: "product_title", label: "Product" }, { key: "physical_qty", label: "Physical" }, { key: "available_qty", label: "Available" }] },
  "/admin/customers": { endpoint: "/admin/customers", key: "customers", cols: [{ key: "customer_number", label: "Customer #" }, { key: "full_name", label: "Name" }, { key: "customer_type", label: "Type" }, { key: "status", label: "Status" }] },
  "/admin/advertisements": { endpoint: "/admin/advertisements", key: "advertisements", cols: [{ key: "campaignName", label: "Campaign" }, { key: "placement", label: "Placement" }, { key: "priority", label: "Priority" }, { key: "status", label: "Status" }] },
  "/admin/offers": { endpoint: "/admin/offers", key: "offers", cols: [{ key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "discountType", label: "Type" }, { key: "status", label: "Status" }] },
  "/admin/coupons": { endpoint: "/admin/offers", key: "offers", cols: [{ key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "discountType", label: "Type" }, { key: "status", label: "Status" }] },
  "/admin/campaigns": { endpoint: "/admin/advertisements", key: "advertisements", cols: [{ key: "campaignName", label: "Campaign" }, { key: "placement", label: "Placement" }, { key: "status", label: "Status" }] },
  "/admin/website": { endpoint: "/admin/cms/pages", key: "pages", cols: [{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "pageType", label: "Type" }, { key: "status", label: "Status" }] },
  "/admin/website/pages": { endpoint: "/admin/cms/pages", key: "pages", cols: [{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "pageType", label: "Type" }, { key: "status", label: "Status" }] },
  "/admin/website/banners": { endpoint: "/admin/banners", key: "banners", cols: [{ key: "title", label: "Title" }, { key: "placement", label: "Placement" }, { key: "status", label: "Status" }] },
  "/admin/website/navigation": { endpoint: "/admin/cms/navigation", key: "items", cols: [{ key: "location", label: "Location" }, { key: "label", label: "Label" }, { key: "href", label: "Destination" }] },
  "/admin/website/footer": { endpoint: "/admin/cms/navigation", key: "items", cols: [{ key: "location", label: "Location" }, { key: "label", label: "Label" }, { key: "href", label: "Destination" }] },
  // Phase 2E newly live-wired operational screens
  "/admin/goods-receipts": { endpoint: "/admin/goods-receipts", key: "goodsReceipts", cols: [{ key: "reference", label: "GRN Ref" }, { key: "status", label: "Status" }, { key: "created_at", label: "Received At" }] },
  "/admin/purchase-returns": { endpoint: "/admin/purchase-returns", key: "purchaseReturns", cols: [{ key: "reference", label: "PR Ref" }, { key: "status", label: "Status" }, { key: "created_at", label: "Created At" }] },
  "/admin/returns": { endpoint: "/admin/returns", key: "returns", cols: [{ key: "return_number", label: "Return #" }, { key: "reason", label: "Reason" }, { key: "status", label: "Status" }] },
  "/admin/refunds": { endpoint: "/admin/refunds", key: "refunds", cols: [{ key: "refund_number", label: "Refund #" }, { key: "amount_paise", label: "Amount (Paise)" }, { key: "status", label: "Status" }] },
  "/admin/delivery": { endpoint: "/admin/delivery-zones", key: "zones", cols: [{ key: "pincode", label: "PIN" }, { key: "city", label: "City" }, { key: "state", label: "State" }, { key: "status", label: "Status" }] },
  "/admin/delivery-zones": { endpoint: "/admin/delivery-zones", key: "zones", cols: [{ key: "pincode", label: "PIN" }, { key: "city", label: "City" }, { key: "state", label: "State" }, { key: "status", label: "Status" }] },
  "/admin/notifications": { endpoint: "/admin/notifications", key: "notifications", cols: [{ key: "channel", label: "Channel" }, { key: "title", label: "Title" }, { key: "delivery_status", label: "Delivery" }] },
  "/admin/pc-builder/quotations": { endpoint: "/admin/quotations", key: "quotations", cols: [{ key: "quote_number", label: "Quote #" }, { key: "status", label: "Status" }, { key: "grand_total_paise", label: "Total (Paise)" }] },
  "/admin/pc-builder/presets": { endpoint: "/admin/pc-builds", key: "builds", cols: [{ key: "share_code", label: "Code" }, { key: "name", label: "Build Name" }, { key: "build_mode", label: "Mode" }, { key: "compat_status", label: "Compat" }] },
  "/admin/warranty-claims": { endpoint: "/admin/warranty-claims", key: "claims", cols: [{ key: "claim_number", label: "Claim #" }, { key: "warranty_number", label: "Warranty #" }, { key: "resolution_type", label: "Resolution" }, { key: "status", label: "Status" }] },
  "/admin/replacements": { endpoint: "/admin/warranty-claims", key: "claims", cols: [{ key: "claim_number", label: "Claim #" }, { key: "resolution_type", label: "Resolution" }, { key: "status", label: "Status" }] },
  "/admin/installations": { endpoint: "/admin/service-tickets", key: "tickets", cols: [{ key: "ticket_number", label: "Ticket #" }, { key: "subject", label: "Subject" }, { key: "priority", label: "Priority" }, { key: "status", label: "Status" }] },
  "/admin/support/categories": { endpoint: "/admin/service-tickets", key: "tickets", cols: [{ key: "category", label: "Category" }, { key: "subject", label: "Subject" }, { key: "status", label: "Status" }] },
  // Phase 2F remaining list/detail closures
  "/admin/specifications": { endpoint: "/admin/attributes", key: "attributes", cols: [{ key: "name", label: "Specification" }, { key: "slug", label: "Slug" }, { key: "dataType", label: "Type" }] },
  "/admin/pc-builder/components": { endpoint: "/admin/products", key: "products", cols: [{ key: "sku", label: "SKU" }, { key: "title", label: "Component" }, { key: "status", label: "Status" }] },
  "/admin/pc-builder/compatibility": { endpoint: "/admin/pc-builds", key: "builds", cols: [{ key: "share_code", label: "Code" }, { key: "name", label: "Build" }, { key: "compat_status", label: "Compatibility" }] },
  "/admin/website/homepage": { endpoint: "/admin/cms/pages", key: "pages", cols: [{ key: "slug", label: "Slug" }, { key: "title", label: "Section" }, { key: "status", label: "Status" }] },
  "/admin/website/sections": { endpoint: "/admin/banners", key: "banners", cols: [{ key: "title", label: "Section Banner" }, { key: "placement", label: "Placement" }, { key: "status", label: "Status" }] },
};

const LIVE_DETAIL_PREFIXES = [
  { prefix: "/admin/suppliers/", endpoint: "/admin/suppliers", key: "suppliers", cols: [{ key: "code", label: "Code" }, { key: "display_name", label: "Supplier" }, { key: "legal_name", label: "Legal Name" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/purchases/", endpoint: "/admin/purchase-orders", key: "purchaseOrders", cols: [{ key: "reference", label: "PO Ref" }, { key: "supplier_name", label: "Supplier" }, { key: "grand_total_paise", label: "Total (Paise)" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/quotations/", endpoint: "/admin/quotations", key: "quotations", cols: [{ key: "quote_number", label: "Quote #" }, { key: "grand_total_paise", label: "Total (Paise)" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/customers/", endpoint: "/admin/customers", key: "customers", cols: [{ key: "customer_number", label: "Customer #" }, { key: "full_name", label: "Name" }, { key: "customer_type", label: "Type" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/advertisements/", endpoint: "/admin/advertisements", key: "advertisements", cols: [{ key: "campaignName", label: "Campaign" }, { key: "placement", label: "Placement" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/sales/", endpoint: "/admin/orders", key: "orders", cols: [{ key: "order_number", label: "Order #" }, { key: "grand_total_paise", label: "Total (Paise)" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/staff/", endpoint: "/admin/staff", key: "staff", cols: [{ key: "fullName", label: "Staff" }, { key: "email", label: "Email" }, { key: "status", label: "Status" }] },
  { prefix: "/admin/support/", endpoint: "/admin/service-tickets", key: "tickets", cols: [{ key: "ticket_number", label: "Ticket #" }, { key: "subject", label: "Subject" }, { key: "status", label: "Status" }] },
];

const OWNER_CONFIG_ROUTES = {
  "/admin/staff/new": "Owner security & SMTP invite policy required before enabling live staff creation.",
  "/admin/customer-groups": "Owner wholesale pricing tier & credit policy approval required.",
  "/admin/notification-settings": "External SMS/Email/WhatsApp provider credentials required (kept disabled safely).",
  "/admin/notification-templates": "Owner/legal-approved notification message templates required.",
  "/admin/shipping-methods": "Owner-approved logistics carrier, rate matrix, and store pickup addresses required.",
  "/admin/support/templates": "Owner-approved customer support response templates required.",
};

export function AdminGenericSectionView({ title, subtitle, description, status = "Preview — Backend Required" }) {
  const pathname = usePathname();
  const backendMode = isBackendAuthEnabled();
  const createFormMap = {
    "/admin/suppliers/new": LiveCreateSupplierForm,
    "/admin/advertisements/new": LiveCreateAdvertisementForm,
    "/admin/purchases/new": LiveCreatePurchaseOrderForm,
    "/admin/quotations/new": LiveCreateQuotationForm,
  };
  const CreateFormComp = backendMode ? createFormMap[pathname] : null;
  const detailMatch = LIVE_DETAIL_PREFIXES.find((d) => pathname?.startsWith(d.prefix) && pathname !== `${d.prefix}new`) || null;
  const binding = LIVE_ADMIN_ROUTE_MAP[pathname] || detailMatch || null;
  const ownerConfigMsg = OWNER_CONFIG_ROUTES[pathname] || null;
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!backendMode || !binding || CreateFormComp || ownerConfigMsg) return;
    let active = true;
    setLoading(true);
    setErrMsg(null);
    apiClient
      .get(binding.endpoint, { csrfContext: "admin" })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.[binding.key];
        setRows(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!active) return;
        setErrMsg(err?.status === 401 ? "Sign in as Admin to load live MySQL records." : err?.status === 403 ? "Access denied by backend RBAC." : (err?.message || "Failed to load records."));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [backendMode, pathname, binding, CreateFormComp, ownerConfigMsg, reloadKey]);

  if (CreateFormComp) {
    return (
      <AdminShell title={title} subtitle={subtitle}>
        <CreateFormComp />
      </AdminShell>
    );
  }

  if (backendMode && ownerConfigMsg) {
    return (
      <AdminShell title={title} subtitle={subtitle}>
        <FormSection title={`${title} — Configuration Required`} description={description}>
          <div className="flex flex-col gap-2 text-body-sm">
            <StatusBadge status="Pending" />
            <p className="text-muted-text">{ownerConfigMsg} Zero unapproved values or fictional defaults are active.</p>
          </div>
        </FormSection>
      </AdminShell>
    );
  }

  if (backendMode && binding) {
    return (
      <AdminShell title={title} subtitle={`${subtitle || ""} · Connected to ${binding.endpoint}`}>
        <FormSection title={`${title} (Live MySQL)`} description={description}>
          {loading && <TableSkeleton rows={5} columns={Math.max(3, binding.cols.length)} />}
          {!loading && errMsg && (
            <LoadErrorState
              title="Unable to load live records"
              message={errMsg}
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          )}
          {!loading && !errMsg && rows && rows.length === 0 && (
            <p className="text-body-sm text-muted-text py-4">No records exist in MySQL yet. Zero fictional data is fabricated.</p>
          )}
          {!loading && !errMsg && rows && rows.length > 0 && (
            <DataTable
              rows={rows.map((r, i) => ({ id: r.id || String(i), ...r }))}
              columns={binding.cols.map((c) => ({
                key: c.key,
                label: c.label,
                render: (r) => (c.key === "status" ? <StatusBadge status={r[c.key] || "active"} /> : String(r[c.key] ?? "—")),
              }))}
            />
          )}
        </FormSection>
      </AdminShell>
    );
  }

  return (
    <AdminShell title={title} subtitle={subtitle}>
      <FormSection title={title} description={description}>
        <div className="flex flex-col gap-3 text-body-sm">
          <StatusBadge status="Pending" />
          <p className="text-muted-text">
            {backendMode
              ? "Deferred to Phase 2E backend module or owner workflow approval. Zero fictional records fabricated."
              : `${status}. Zero fictional commercial records are fabricated to populate this operational screen.`}
          </p>
          <p className="text-xs text-muted-text">
            Architecture and service contracts are prepared in <code className="font-mono">services/adminStoreService.js</code> and <code className="font-mono">lib/adminConstants.js</code>.
          </p>
        </div>
      </FormSection>
    </AdminShell>
  );
}
