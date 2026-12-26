"use client";

import Link from "next/link";
import { Package, Heart, Cpu, MapPin, Bell, Clock, LifeBuoy, ArrowRight } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { filterOrdersForAccount } from "@/services/accountDataService";
import { ORDER_STATUS_LABELS } from "@/lib/orderWorkflow";
import { formatPaiseINR } from "@/lib/money";

export function AccountDashboardClient() {
  const {
    demoSession,
    demoOrders,
    wishlistCount,
    savedPcBuilds,
    accountAddresses,
    recentlyViewedSlugs,
    unreadNotificationCount,
  } = useStore();

  const acctId = demoSession?.accountId;
  const myOrders = filterOrdersForAccount(demoOrders, { accountId: acctId });
  const activeCount = filterOrdersForAccount(demoOrders, { accountId: acctId, tab: "active" }).length;

  const cards = [
    { label: "My Orders", count: myOrders.length, sub: `${activeCount} active`, href: "/account/orders", bg: "bg-warm-cream", Icon: Package },
    { label: "Wishlist", count: wishlistCount, sub: "Saved items", href: "/account/wishlist", bg: "bg-soft-lavender", Icon: Heart },
    { label: "Saved PC Builds", count: savedPcBuilds.length, sub: "Local configs", href: "/account/pc-builds", bg: "bg-fresh-lime", Icon: Cpu },
    { label: "Addresses", count: accountAddresses.length, sub: "Synthetic saved", href: "/account/addresses", bg: "bg-soft-blue", Icon: MapPin },
    { label: "Recently Viewed", count: recentlyViewedSlugs.length, sub: "History", href: "/account/recently-viewed", bg: "bg-surface-container", Icon: Clock },
    { label: "Notifications", count: unreadNotificationCount, sub: "Unread", href: "/account/notifications", bg: "bg-warm-cream", Icon: Bell },
  ];

  return (
    <AccountShell
      title={demoSession ? `Welcome, ${demoSession.profile.displayName}` : "Account Dashboard"}
      subtitle="All dashboard counts are derived live from your local demonstration state — zero fabricated activity or reward points."
    >
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className={`rounded-xl border border-outline-variant p-5 flex flex-col justify-between gap-3 hover:-translate-y-0.5 hover:border-deep-charcoal transition-all ${c.bg}`}
          >
            <div className="flex items-center justify-between">
              <c.Icon className="w-5 h-5 text-on-surface" />
              <ArrowRight className="w-4 h-4 text-muted-text" />
            </div>
            <div>
              <p className="font-display text-display-md-mobile text-on-surface tabular-nums">
                {c.count}
              </p>
              <p className="font-headline text-label-lg text-on-surface">{c.label}</p>
              <p className="font-body text-xs text-muted-text">{c.sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Orders */}
      <section className="rounded-xl bg-surface border border-outline-variant p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-headline-sm">Recent Demo Orders</h2>
          <Link href="/account/orders" className="font-label text-label-sm underline">
            View all →
          </Link>
        </div>
        {myOrders.length === 0 ? (
          <p className="font-body text-body-sm text-muted-text">
            No demonstration orders yet for this synthetic account.{" "}
            <Link href="/shop" className="underline text-on-surface">Continue shopping</Link>.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {myOrders.slice(0, 3).map((o) => (
              <li
                key={o.reference}
                className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3.5 flex flex-wrap items-center justify-between gap-2 text-body-sm"
              >
                <div>
                  <Link href={`/account/orders/${o.reference}`} className="font-mono font-label hover:text-primary">
                    {o.reference}
                  </Link>
                  <p className="text-xs text-muted-text">
                    {ORDER_STATUS_LABELS[o.status] || o.status} · {o.items.length} line(s)
                  </p>
                </div>
                <span className="font-mono tabular-nums">
                  {formatPaiseINR(o.pricing?.grandTotalPaise)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Support & Continue Shopping Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/account/support" className="rounded-xl bg-deep-charcoal text-on-deep-charcoal p-5 flex items-center justify-between gap-3">
          <div>
            <p className="font-headline text-headline-sm">Customer Support Portal</p>
            <p className="text-xs text-secondary mt-0.5">Preview tickets &amp; order enquiries</p>
          </div>
          <LifeBuoy className="w-6 h-6 text-tertiary shrink-0" />
        </Link>
        <Link href="/shop" className="rounded-xl bg-primary text-on-primary p-5 flex items-center justify-between gap-3">
          <div>
            <p className="font-headline text-headline-sm">Continue Shopping</p>
            <p className="text-xs opacity-90 mt-0.5">Browse approved demo electronics</p>
          </div>
          <ArrowRight className="w-6 h-6 shrink-0" />
        </Link>
      </div>
    </AccountShell>
  );
}
