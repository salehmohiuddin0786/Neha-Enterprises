"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  User,
  Bell,
  Package,
  RotateCcw,
  Wallet,
  Heart,
  Cpu,
  Clock,
  MapPin,
  FileText,
  Building2,
  LifeBuoy,
  ShieldCheck,
  SlidersHorizontal,
  LogOut,
  Menu,
  X,
  Lock,
} from "lucide-react";
import { ACCOUNT_NAV_GROUPS } from "@/lib/accountConstants";
import { useStore } from "@/hooks/useStore";

const ICON_MAP = {
  LayoutDashboard,
  User,
  Bell,
  Package,
  RotateCcw,
  Wallet,
  Heart,
  Cpu,
  Clock,
  MapPin,
  FileText,
  Building2,
  LifeBuoy,
  ShieldCheck,
  SlidersHorizontal,
};

export function AccountShell({ title, subtitle, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { demoSession, demoLogout, unreadNotificationCount } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  // Graceful unauthenticated view with preserved ?next= redirect
  if (!demoSession) {
    const loginHref = `/login?next=${encodeURIComponent(pathname || "/account")}`;
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-8 sm:p-10">
          <Lock className="w-10 h-10 mx-auto text-primary mb-3" />
          <span className="inline-block px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
            DEMO ACCOUNT REQUIRED
          </span>
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream mt-3">
            Sign in to preview your account
          </h1>
          <p className="font-body text-body-sm text-on-warm-cream/85 mt-2 max-w-md mx-auto">
            This frontend route guard previews authenticated navigation only (not production security). Sign in with a synthetic demo account to continue to <span className="font-mono">{pathname}</span>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link
              href={loginHref}
              className="px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
            >
              Sign In (Demo)
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 rounded-full border border-deep-charcoal font-label text-label-md"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const profile = demoSession.profile;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-12">
      {/* Top Demo Strip + Mobile Menu Button */}
      <div className="flex items-center justify-between gap-3 mb-5 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-full bg-deep-charcoal text-tertiary font-display text-sm flex items-center justify-center shrink-0">
            {profile.initials || "D"}
          </span>
          <div className="min-w-0">
            <p className="font-headline text-label-lg truncate">{profile.displayName}</p>
            <p className="font-label text-[11px] text-muted-text">Synthetic Demo Account</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "Close account menu" : "Open account menu"}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-outline-variant font-label text-label-sm shrink-0"
        >
          {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile Collapsible Nav */}
      {menuOpen && (
        <nav aria-label="Mobile account navigation" className="lg:hidden rounded-xl bg-surface border border-outline-variant p-4 mb-5 flex flex-col gap-4">
          {ACCOUNT_NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="font-label text-[11px] text-muted-text uppercase mb-1.5">
                {group.title}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {group.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                  const active = pathname === item.href || (item.href !== "/account" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-DEFAULT font-label text-label-sm ${
                        active ? "bg-deep-charcoal text-on-deep-charcoal" : "hover:bg-surface-container-high"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.showBadge && unreadNotificationCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-primary text-on-primary text-[10px]">
                          {unreadNotificationCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              demoLogout();
              router.push("/login");
            }}
            className="inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-error text-error font-label text-label-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign Out (Demo)
          </button>
        </nav>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-32">
          <div className="rounded-xl bg-deep-charcoal text-on-deep-charcoal p-5 flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-tertiary text-on-tertiary font-display text-headline-sm flex items-center justify-center shrink-0">
              {profile.initials || "D"}
            </span>
            <div className="min-w-0">
              <p className="font-headline text-label-lg truncate">{profile.displayName}</p>
              <p className="font-body text-xs text-secondary truncate">{profile.email}</p>
            </div>
          </div>

          <nav aria-label="Account navigation" className="rounded-xl bg-surface border border-outline-variant p-4 flex flex-col gap-4">
            {ACCOUNT_NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="font-label text-[11px] text-muted-text uppercase px-2 mb-1.5">
                  {group.title}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                    const active = pathname === item.href || (item.href !== "/account" && pathname.startsWith(item.href));
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-DEFAULT font-label text-label-sm transition-colors ${
                            active
                              ? "bg-deep-charcoal text-on-deep-charcoal"
                              : "text-on-surface hover:bg-warm-cream"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.showBadge && unreadNotificationCount > 0 && (
                            <span className="min-w-5 h-5 px-1 rounded-full bg-primary text-on-primary text-[11px] flex items-center justify-center tabular-nums">
                              {unreadNotificationCount}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            <button
              type="button"
              data-testid="account-logout"
              onClick={() => {
                demoLogout();
                router.push("/login");
              }}
              className="mt-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-error text-error font-label text-label-sm hover:bg-error hover:text-on-error transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out (Demo)
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 min-w-0 flex flex-col gap-5">
          {title && (
            <header className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="font-display text-headline-lg sm:text-display-md text-on-surface">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="font-body text-body-sm text-muted-text mt-1">
                      {subtitle}
                    </p>
                  )}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-warm-cream text-on-warm-cream font-label text-[11px]">
                  Demo Preview · Not Production Auth
                </span>
              </div>
            </header>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
