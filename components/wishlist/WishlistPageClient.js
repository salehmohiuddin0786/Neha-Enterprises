"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { ALL_PRODUCTS } from "@/data/products";
import { useStore } from "@/hooks/useStore";
import { formatINR } from "@/lib/format";

export function WishlistPageClient() {
  const { wishlistIds, toggleWishlist, clearWishlist, addToCart, setIsCartOpen } =
    useStore();

  const items = wishlistIds
    .map((id) => ALL_PRODUCTS.find((p) => p.id === id || p.slug === id))
    .filter(Boolean);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Wishlist</span>
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm">
            <Heart className="w-3.5 h-3.5" />
            {items.length} SAVED
          </span>
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface mt-2">
            Your Wishlist
          </h1>
          <p className="font-body text-body-md text-muted-text mt-1">
            Saved demo items persist locally and stay synced with the wishlist drawer.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/shop"
            className="px-4 py-2 rounded-full border border-outline-variant font-label text-label-sm hover:border-deep-charcoal"
          >
            Continue Shopping
          </Link>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className="px-4 py-2 rounded-full border border-error text-error font-label text-label-sm hover:bg-error hover:text-on-error transition-colors"
            >
              Clear Wishlist
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-12 text-center">
          <Heart className="w-10 h-10 mx-auto text-muted-text mb-3" />
          <h2 className="font-headline text-headline-md text-on-warm-cream">
            Your wishlist is empty
          </h2>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-1.5">
            Save demo products from any listing or detail page to revisit them anytime.
          </p>
          <Link
            href="/shop"
            className="inline-block mt-5 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((product) => (
            <article
              key={product.id}
              className="rounded-xl bg-surface border border-outline-variant overflow-hidden flex flex-col"
            >
              <Link href={`/products/${product.slug}`} className="block bg-surface-container">
                <img
                  src={product.image}
                  alt={product.title}
                  className="w-full h-52 object-cover"
                />
              </Link>
              <div className="p-4 flex flex-col gap-2 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-muted-text truncate">
                    {product.brand}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-container-high font-label text-label-sm text-on-surface shrink-0">
                    {product.condition}
                  </span>
                </div>
                <Link
                  href={`/products/${product.slug}`}
                  className="font-headline text-headline-sm text-on-surface hover:text-primary"
                >
                  {product.title}
                </Link>
                <p className="font-mono text-headline-sm text-on-surface tabular-nums mt-auto">
                  {formatINR(product.price)}
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(product);
                      toggleWishlist(product.id, product.title);
                      setIsCartOpen(true);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-primary/90"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id, product.title)}
                    aria-label={`Remove ${product.title} from wishlist`}
                    className="w-10 h-10 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
