"use client";

import { Search, ShieldAlert, X } from "lucide-react";

const BADGE_STYLES = {
  active: "bg-tertiary text-on-tertiary",
  approved: "bg-tertiary text-on-tertiary",
  completed: "bg-tertiary text-on-tertiary",
  delivered: "bg-tertiary text-on-tertiary",
  balanced: "bg-tertiary text-on-tertiary",
  draft: "bg-surface-container-high text-muted-text",
  inactive: "bg-surface-container-high text-muted-text",
  archived: "bg-surface-container-high text-muted-text",
  pending: "bg-warm-cream text-on-warm-cream border border-primary/40",
  processing: "bg-soft-blue text-on-soft-blue",
  placed: "bg-soft-blue text-on-soft-blue",
  "under review": "bg-soft-lavender text-on-soft-lavender",
  warning: "bg-warm-cream text-on-warm-cream border border-primary/50",
  cancelled: "bg-error/15 text-error",
  rejected: "bg-error/15 text-error",
  error: "bg-error/15 text-error",
};

export function StatusBadge({ status }) {
  const label = String(status || "Draft");
  const key = label.toLowerCase();
  const cls = BADGE_STYLES[key] || "bg-surface-container-high text-on-surface";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-[11px] whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

export function MetricCard({ label, value, sub, accent = "bg-surface", icon: Icon }) {
  return (
    <div className={`rounded-xl border border-outline-variant p-4 flex flex-col justify-between gap-2 ${accent}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-xs text-muted-text truncate">{label}</span>
        {Icon && <Icon className="w-4 h-4 text-on-surface shrink-0" />}
      </div>
      <p className="font-display text-headline-md text-on-surface tabular-nums leading-tight">
        {value}
      </p>
      {sub && <p className="text-[11px] text-muted-text truncate">{sub}</p>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <div className="flex items-center rounded-full bg-surface border border-outline-variant px-3.5 py-1.5 min-w-[200px]">
      <Search className="w-4 h-4 text-muted-text mr-2 shrink-0" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent border-none p-0 text-body-sm focus:ring-0"
      />
    </div>
  );
}

export function FilterBar({ children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-surface border border-outline-variant p-3">
      {children}
    </div>
  );
}

export function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 text-xs font-label pt-3">
      <span className="text-muted-text">Page {page} of {totalPages}</span>
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1 rounded-full border border-outline-variant disabled:opacity-40"
        >
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1 rounded-full border border-outline-variant disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function FormSection({ title, description, children }) {
  return (
    <section className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-4">
      <div>
        <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
        {description && <p className="text-xs text-muted-text mt-0.5">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-xl bg-warm-cream/60 border border-outline-variant p-8 text-center">
      {Icon && <Icon className="w-8 h-8 mx-auto text-muted-text mb-2" />}
      <p className="font-headline text-headline-sm text-on-surface">{title}</p>
      {description && <p className="text-xs text-muted-text mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }) {
  return (
    <div className="flex flex-col gap-2.5 animate-pulse" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded-DEFAULT bg-surface-container-high" />
      ))}
    </div>
  );
}

export function ConfirmationDialog({ open, title, message, confirmLabel = "Confirm", onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-deep-charcoal/50 flex items-center justify-center p-4" onClick={onCancel}>
      <div className="w-full max-w-md rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-headline text-headline-sm">{title}</h3>
          <button type="button" onClick={onCancel} aria-label="Close dialog"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-body-sm text-muted-text">{message}</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-full border border-outline-variant font-label text-xs">Cancel</button>
          <button type="button" onClick={onConfirm} className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-xs">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function PermissionGuard({ allowed, fallbackMessage = "Role restriction preview: current demo role does not have access to this module.", children }) {
  if (!allowed) {
    return (
      <div className="rounded-xl bg-warm-cream border border-primary/40 p-6 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="text-body-sm">
          <p className="font-headline text-label-lg">Restricted View (Role Preview)</p>
          <p className="text-xs text-muted-text mt-0.5">{fallbackMessage} Backend APIs must enforce real authorization.</p>
        </div>
      </div>
    );
  }
  return children;
}

export function AuditTimeline({ entries = [] }) {
  if (entries.length === 0) {
    return <p className="text-xs text-muted-text">No demonstration audit events recorded yet.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {entries.map((e) => (
        <li key={e.id} className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 text-xs">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-mono font-label">{e.action} · {e.entity}</span>
            <span className="text-muted-text">{new Date(e.timestamp).toLocaleString("en-IN")}</span>
          </div>
          <p className="text-muted-text mt-0.5">
            Actor: {e.actor} {e.newValue !== null && e.newValue !== undefined ? `· → ${String(e.newValue)}` : ""} {e.reason ? `· ${e.reason}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function ImagePicker({ value, onChange, label = "Image Asset Path" }) {
  const presets = [
    "/images/stitch/stitch-01-874d5d72d38f.jpg",
    "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
    "/images/stitch/stitch-03-24cc3a9dca55.jpg",
    "/images/stitch/stitch-04-d3e3d928c6ba.jpg",
    "/images/products/laptop.jpg",
    "/images/products/smart-tv.jpg",
    "/images/products/gpu.jpg",
    "/images/products/keyboard-mouse.jpg",
  ];
  return (
    <div className="flex flex-col gap-2">
      <label className="font-label text-xs">{label}</label>
      <select value={value || presets[0]} onChange={(e) => onChange(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm">
        {presets.map((p) => (
          <option key={p} value={p}>{p.split("/").pop()}</option>
        ))}
      </select>
    </div>
  );
}

export function PrintLayout({ title, format = "a4", children }) {
  const widthClass =
    format === "thermal-58"
      ? "max-w-[240px]"
      : format === "thermal-80"
      ? "max-w-[320px]"
      : format === "a5"
      ? "max-w-[560px]"
      : "max-w-[820px]";
  return (
    <div className={`mx-auto rounded-xl bg-surface border border-outline-variant p-6 ${widthClass}`}>
      <p className="text-center font-mono text-[11px] text-error uppercase tracking-widest mb-3">
        DEMO DOCUMENT ONLY — NOT AN OFFICIAL GST INVOICE OR RECEIPT
      </p>
      <div className="flex justify-between items-start border-b border-outline-variant pb-3 mb-4 gap-2">
        <div>
          <p className="font-display text-headline-sm">NEHA ENTERPRISES</p>
          <p className="text-[11px] text-muted-text">Everything Tech. Anything Possible.</p>
        </div>
        <span className="font-label text-xs uppercase text-muted-text">{title} ({format})</span>
      </div>
      {children}
    </div>
  );
}
