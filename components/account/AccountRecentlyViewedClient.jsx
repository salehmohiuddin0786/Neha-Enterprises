"use client";

import Link from "next/link";
import { Clock, ShoppingBag, Heart, ArrowLeftRight } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { ALL_PRODUCTS } from "@/data/products";
import { useStore } from "@/hooks/useStore";
import { formatINR } from "@/lib/format";

export function AccountRecentlyViewedClient() {
  const { recentlyViewedSlugs, clearRecentlyViewed, addToCart, toggleWishlist, addToCompare } = useStore();
  const products = recentlyViewedSlugs
    .map((slug) => ALL_PRODUCTS.find((p) => p.slug === slug))
    .filter(Boolean);

  return (
    <AccountShell title="Recently Viewed" subtitle="Reuses your deduplicated local viewing history.">
      {products.length > 0 && (
        <div className="flex justify-end">
          <button type="button" onClick={clearRecentlyViewed} className="px-4 py-2 rounded-full border border-error text-error font-label text-xs">
            Clear Viewing History
          </button>
        </div>
      )}
      {products.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <Clock className="w-9 h-9 mx-auto text-muted-text mb-2" />
          <p className="font-headline text-headline-sm">No recently viewed products yet</p>
          <Link href="/shop" className="inline-block mt-4 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm">
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <article key={p.id} className="rounded-xl bg-surface border border-outline-variant overflow-hidden flex flex-col">
              <Link href={`/products/${p.slug}`}>
                <img src={p.image} alt={p.title} className="w-full h-44 object-cover bg-surface-container" />
              </Link>
              <div className="p-4 flex flex-col gap-2 flex-1">
                <Link href={`/products/${p.slug}`} className="font-headline text-label-lg hover:text-primary">{p.title}</Link>
                <p className="font-mono text-mono-md tabular-nums mt-auto">{formatINR(p.price)}</p>
                <div className="flex gap-1.5 pt-1">
                  <button type="button" onClick={() => addToCart(p)} className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full bg-primary text-on-primary font-label text-xs">
                    <ShoppingBag className="w-3.5 h-3.5" /> Add
                  </button>
                  <button type="button" aria-label="Wishlist" onClick={() => toggleWishlist(p.id, p.title)} className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center">
                    <Heart className="w-4 h-4" />
                  </button>
                  <button type="button" aria-label="Compare" onClick={() => addToCompare(p)} className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center">
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
