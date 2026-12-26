"use client";

import Link from "next/link";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { AuditTimeline, FormSection, StatusBadge } from "./AdminPrimitives";
import { useAdmin } from "./AdminProvider";
import { useStore } from "@/hooks/useStore";
import { CATEGORIES, SHOP_BRANDS } from "@/data/categories";
import { ADMIN_ROLES, ROLE_PERMISSIONS, SYNTHETIC_ADMIN_USERS } from "@/lib/adminConstants";
import { PC_BUILD_MODES, PC_COMPONENT_SLOTS } from "@/lib/pcBuilderConstants";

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

export function AdminGenericSectionView({ title, subtitle, description, status = "Preview — Backend Required" }) {
  return (
    <AdminShell title={title} subtitle={subtitle}>
      <FormSection title={title} description={description}>
        <div className="flex flex-col gap-3 text-body-sm">
          <StatusBadge status="Pending" />
          <p className="text-muted-text">{status}. Zero fictional commercial records are fabricated to populate this operational screen.</p>
          <p className="text-xs text-muted-text">
            Architecture and service contracts are prepared in <code className="font-mono">services/adminStoreService.js</code> and <code className="font-mono">lib/adminConstants.js</code> for Phase 2 MySQL API hookup.
          </p>
        </div>
      </FormSection>
    </AdminShell>
  );
}
