"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, BarChart3, History, Package, FolderTree, Tag, IndianRupee,
  FileSpreadsheet, Image as ImageIcon, Boxes, ArrowLeftRight, Warehouse, Truck,
  ClipboardList, ShoppingCart, Receipt, Calculator, MapPin, RotateCcw, Users,
  Cpu, Building2, FileText, Globe, Megaphone, Percent, LifeBuoy, Bell, Landmark,
  Wallet, Scale, Printer, ShieldCheck, Settings, Menu, X, ChevronDown, LogOut,
  Plus, ExternalLink, Search, PanelLeftClose, PanelLeftOpen, Lock,
} from "lucide-react";
import { ADMIN_NAV_GROUPS, ADMIN_ROLES } from "@/lib/adminConstants";
import { BrandedLoadingScreen } from "@/components/ui/LoadingSystem";
import { useAdmin } from "./AdminProvider";

const ICONS = {
  LayoutDashboard, BarChart3, History, Package, FolderTree, Tag, IndianRupee,
  FileSpreadsheet, Image: ImageIcon, Boxes, ArrowLeftRight, Warehouse, Truck,
  ClipboardList, ShoppingCart, Receipt, Calculator, MapPin, RotateCcw, Users,
  Cpu, Building2, FileText, Globe, Megaphone, Percent, LifeBuoy, Bell, Landmark,
  Wallet, Scale, Printer, ShieldCheck, Settings,
};

export function AdminShell({ title, subtitle, actions, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { adminSession, adminAuthLoading, adminLogout, switchAdminRolePreview, auditLogs, adminToast } = useAdmin();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState(() =>
    Object.fromEntries(ADMIN_NAV_GROUPS.map((g) => [g.title, true]))
  );
  const [quickOpen, setQuickOpen] = useState(false);
  const [globalQ, setGlobalQ] = useState("");

  // Show branded V3 workspace loader during initial admin auth hydration
  if (adminAuthLoading) {
    return <BrandedLoadingScreen message="Preparing your workspace..." />;
  }

  // Separate Admin Demo Guard
  if (!adminSession) {
    return (
      <div className="min-h-screen bg-surface-container flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-xl bg-surface border border-outline-variant p-8 text-center shadow-sm">
          <Lock className="w-10 h-10 mx-auto text-primary mb-3" />
          <span className="inline-block px-3 py-1 rounded-full bg-deep-charcoal text-tertiary font-label text-xs">
            ADMIN ERP · DEMO GUARD
          </span>
          <h1 className="font-display text-headline-lg mt-3">Administrator Sign In</h1>
          <p className="text-body-sm text-muted-text mt-1.5">
            Admin sessions are strictly separate from customer accounts. Frontend guards are preview UI only — backend APIs enforce real authorization.
          </p>
          <div className="flex flex-col gap-2.5 mt-6">
            <Link
              href={`/admin/login?next=${encodeURIComponent(pathname || "/admin")}`}
              className="py-3 rounded-full bg-primary text-on-primary font-label text-sm"
            >
              Open Admin Demo Login
            </Link>
            <Link href="/" className="py-2.5 rounded-full border border-outline-variant font-label text-xs">
              ← Return to Public Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const user = adminSession.user;
  const segments = (pathname || "/admin").split("/").filter(Boolean);

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex flex-col h-full bg-deep-charcoal text-on-deep-charcoal">
      <div className="px-4 py-4 border-b border-dark-outline-variant flex items-center justify-between gap-2 shrink-0">
        {(!collapsed || isMobile) && (
          <Link href="/admin" className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-sm bg-primary text-on-primary font-display flex items-center justify-center shrink-0">
              N
            </span>
            <span className="font-display text-sm tracking-wide truncate">NEHA ERP</span>
          </Link>
        )}
        {isMobile ? (
          <button type="button" aria-label="Close sidebar" onClick={() => setMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((v) => !v)}
            className="text-secondary hover:text-on-deep-charcoal"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-2.5 py-3 flex flex-col gap-3">
        {ADMIN_NAV_GROUPS.map((group) => {
          const isOpen = openGroups[group.title] !== false;
          return (
            <div key={group.title}>
              {(!collapsed || isMobile) && (
                <button
                  type="button"
                  onClick={() => setOpenGroups((p) => ({ ...p, [group.title]: !isOpen }))}
                  className="w-full px-2 mb-1 flex items-center justify-between font-label text-[10px] uppercase tracking-wider text-secondary/75"
                >
                  <span>{group.title}</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                </button>
              )}
              {(isOpen || (collapsed && !isMobile)) && (
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const Icon = ICONS[item.icon] || LayoutDashboard;
                    const active = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href + "/"));
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          title={item.label}
                          onClick={() => isMobile && setMobileOpen(false)}
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-DEFAULT font-label text-xs transition-colors ${
                            active
                              ? "bg-primary text-on-primary"
                              : "text-on-deep-charcoal/85 hover:bg-dark-surface-container"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-dark-outline-variant shrink-0 flex flex-col gap-2">
        <Link href="/" className="flex items-center gap-2 px-2.5 py-2 rounded-DEFAULT text-xs font-label text-secondary hover:bg-dark-surface-container">
          <ExternalLink className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Public Storefront</span>}
        </Link>
        <button
          type="button"
          data-testid="admin-logout"
          onClick={() => {
            adminLogout();
            router.push("/admin/login");
          }}
          className="flex items-center gap-2 px-2.5 py-2 rounded-DEFAULT text-xs font-label text-error hover:bg-dark-surface-container"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-container text-on-surface flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-all ${collapsed ? "w-16" : "w-60"}`}>
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64 h-full shadow-2xl">{renderSidebarNav(true)}</div>
          <div className="flex-1 bg-deep-charcoal/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky ERP Header */}
        <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (globalQ.trim()) router.push(`/admin/products?q=${encodeURIComponent(globalQ.trim())}`);
              }}
              className="hidden sm:flex items-center flex-1 max-w-md rounded-full bg-surface-container border border-outline-variant px-3.5 py-1.5"
            >
              <Search className="w-4 h-4 text-muted-text mr-2 shrink-0" />
              <input
                type="search"
                value={globalQ}
                onChange={(e) => setGlobalQ(e.target.value)}
                placeholder="Search SKUs, products..."
                className="w-full bg-transparent border-none p-0 text-xs focus:ring-0"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Role Preview Switcher */}
            <label htmlFor="admin-role-switch" className="sr-only">Preview Role</label>
            <select
              id="admin-role-switch"
              value={user.role}
              onChange={(e) => switchAdminRolePreview(e.target.value)}
              className="hidden md:block rounded-full border border-outline-variant bg-warm-cream px-3 py-1 text-xs font-label focus:ring-0"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r.id} value={r.id}>Role: {r.short}</option>
              ))}
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>
              {quickOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl bg-surface border border-outline-variant p-2 shadow-xl text-xs font-label z-40">
                  <Link href="/admin/products/new" onClick={() => setQuickOpen(false)} className="block px-3 py-2 rounded-sm hover:bg-warm-cream">New Product</Link>
                  <Link href="/admin/purchases/new" onClick={() => setQuickOpen(false)} className="block px-3 py-2 rounded-sm hover:bg-warm-cream">New Purchase Order</Link>
                  <Link href="/admin/quotations/new" onClick={() => setQuickOpen(false)} className="block px-3 py-2 rounded-sm hover:bg-warm-cream">New Quotation</Link>
                  <Link href="/admin/expenses/new" onClick={() => setQuickOpen(false)} className="block px-3 py-2 rounded-sm hover:bg-warm-cream">Record Expense</Link>
                </div>
              )}
            </div>

            <Link href="/admin/audit-logs" aria-label="Audit logs" className="relative w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center">
              <Bell className="w-4 h-4" />
              {auditLogs.length > 0 && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-primary" />}
            </Link>

            <Link href="/admin/profile" className="flex items-center gap-2 pl-1">
              <span className="w-8 h-8 rounded-full bg-deep-charcoal text-tertiary font-display text-xs flex items-center justify-center shrink-0">
                {user.initials}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="p-4 sm:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">
          {/* Breadcrumbs */}
          <nav aria-label="Admin breadcrumb" className="flex items-center gap-1.5 text-[11px] font-label text-muted-text flex-wrap">
            {segments.map((seg, i) => {
              const href = "/" + segments.slice(0, i + 1).join("/");
              const isLast = i === segments.length - 1;
              return (
                <span key={href} className="inline-flex items-center gap-1.5">
                  {i > 0 && <span>/</span>}
                  {isLast ? (
                    <span className="text-on-surface capitalize">{seg.replace(/-/g, " ")}</span>
                  ) : (
                    <Link href={href} className="hover:text-on-surface capitalize">{seg.replace(/-/g, " ")}</Link>
                  )}
                </span>
              );
            })}
          </nav>

          {(title || actions) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                {title && <h1 className="font-display text-headline-lg text-on-surface">{title}</h1>}
                {subtitle && <p className="text-xs sm:text-body-sm text-muted-text mt-0.5">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Admin Toast */}
      {adminToast && (
        <div role="status" className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs shadow-xl border border-dark-outline-variant">
          {adminToast}
        </div>
      )}
    </div>
  );
}
