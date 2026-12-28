"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, Search, ShoppingBag } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { ALL_PRODUCTS } from "@/data/products";
import {
  filterOrdersForAccount,
  revalidateBuyAgainItem,
} from "@/services/accountDataService";
import { ORDER_STATUS_LABELS } from "@/lib/orderWorkflow";
import { formatPaiseINR } from "@/lib/money";

const TABS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "returned", label: "Returned" },
];

export function AccountOrdersClient() {
  const { demoSession, demoOrders, addToCart, setIsCartOpen, showToast } = useStore();
  const [tab, setTab] = useState("all");
  const [searchRef, setSearchRef] = useState("");
  const [dateFilter, setDateFilter] = useState("all");

  const orders = useMemo(
    () =>
      filterOrdersForAccount(demoOrders, {
        accountId: demoSession?.accountId,
        tab,
        searchRef,
        dateFilter,
      }),
    [demoOrders, demoSession?.accountId, tab, searchRef, dateFilter]
  );

  const handleBuyAgain = (order) => {
    let addedCount = 0;
    const notes = [];
    for (const item of order.items || []) {
      const check = revalidateBuyAgainItem(item, ALL_PRODUCTS);
      if (!check.available) {
        notes.push(`${item.name}: ${check.reason}`);
        continue;
      }
      addToCart(
        {
          ...check.product,
          name: check.product.title,
          variantLabel: check.selectedVariantLabel,
          price: check.currentPrice,
        },
        check.quantity
      );
      addedCount += 1;
      if (check.priceChanged) {
        notes.push(`${item.name} re-priced to current demo price ₹${check.currentPrice.toLocaleString("en-IN")}*`);
      }
    }
    if (notes.length > 0) showToast(notes[0]);
    if (addedCount > 0) setIsCartOpen(true);
  };

  return (
    <AccountShell
      title="My Orders"
      subtitle="Shows only local demonstration orders linked to this synthetic account. Zero fictional orders are generated."
    >
      <div className="rounded-xl bg-surface border border-outline-variant p-4 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-sm border ${
                tab === t.id
                  ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                  : "border-outline-variant text-muted-text"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex items-center flex-1 rounded-full border border-outline-variant bg-surface-container px-3.5 py-2">
            <Search className="w-4 h-4 text-muted-text mr-2 shrink-0" />
            <input
              type="search"
              value={searchRef}
              onChange={(e) => setSearchRef(e.target.value)}
              placeholder="Search by DEMO-NEHA- reference..."
              className="w-full bg-transparent border-none p-0 text-body-sm font-mono focus:ring-0"
            />
          </div>
          <select
            aria-label="Date filter"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-full border border-outline-variant px-4 py-2 text-body-sm focus:ring-0"
          >
            <option value="all">All dates</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <Package className="w-10 h-10 mx-auto text-muted-text mb-3" />
          <h2 className="font-headline text-headline-md text-on-warm-cream">
            No demonstration orders found
          </h2>
          <p className="font-body text-body-sm text-on-warm-cream/85 mt-1">
            Complete the demo checkout flow to inspect order history and Buy Again revalidation.
          </p>
          <Link href="/shop" className="inline-block mt-5 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((o) => (
            <article key={o.reference} className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant">
                <div>
                  <p className="font-mono text-label-lg">{o.reference}</p>
                  <p className="text-xs text-muted-text">
                    {new Date(o.createdAt).toLocaleString("en-IN")} · Demo Order
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-xs">
                    {ORDER_STATUS_LABELS[o.status] || o.status}
                  </span>
                  <span className="font-mono text-headline-sm tabular-nums">
                    {formatPaiseINR(o.pricing?.grandTotalPaise)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {o.items.map((it) => (
                  <div key={it.cartKey} className="flex items-center gap-2.5 bg-surface-container rounded-DEFAULT p-2 pr-3">
                    {it.image && (
                      <img src={it.image} alt={it.name} className="w-11 h-11 rounded-sm object-cover shrink-0" />
                    )}
                    <div className="text-xs">
                      <p className="font-label">{it.quantity}× {it.name}</p>
                      {it.variantLabel && <p className="text-muted-text">{it.variantLabel}</p>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/account/orders/${o.reference}`} className="px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs">
                  View Details
                </Link>
                <Link href={`/track-order?ref=${encodeURIComponent(o.reference)}`} className="px-4 py-2 rounded-full border border-outline-variant font-label text-xs hover:border-deep-charcoal">
                  Track Order
                </Link>
                <button
                  type="button"
                  onClick={() => handleBuyAgain(o)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-xs"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Buy Again
                </button>
                <Link href="/account/support" className="px-4 py-2 rounded-full border border-outline-variant font-label text-xs text-muted-text hover:text-on-surface">
                  Contact Support
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
