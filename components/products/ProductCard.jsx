"use client";

import Link from "next/link";
import { ArrowLeftRight, Heart, Eye } from "lucide-react";
import { HighlightText } from "@/components/ui/HighlightText";
import { useStore } from "@/hooks/useStore";
import { calculateDiscountPercent, formatINR } from "@/lib/format";

export function ProductCard({
  product,
  variant = "home",
  viewMode = "grid",
  searchQuery = "",
}) {
  const { wishlistIds, toggleWishlist, addToCart, addToCompare, setQuickViewProduct } =
    useStore();
  const isSaved = wishlistIds.includes(product.id) || wishlistIds.includes(product.slug);
  const discountPct = calculateDiscountPercent(product.price, product.mrp);
  const displayBadge =
    product.badge || (discountPct ? `SAVE ${discountPct}%` : null);

  if (viewMode === "list") {
    return (
      <article className="rounded-lg bg-surface border border-outline-variant p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-deep-charcoal transition-colors">
        <div className="flex items-center gap-4 min-w-0">
          <Link href={`/products/${product.slug}`} className="shrink-0">
            <img
              src={product.image}
              alt={`${product.brand} ${product.title}`}
              loading="lazy"
              className="w-24 h-20 sm:w-28 sm:h-24 rounded-DEFAULT object-cover bg-surface-container"
            />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-label text-label-sm text-muted-text uppercase">
                <HighlightText text={`${product.brand} · ${product.category}`} query={searchQuery} />
              </span>
              {product.condition && (
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high font-label text-[11px] text-on-surface">
                  {product.condition}
                </span>
              )}
            </div>
            <Link
              href={`/products/${product.slug}`}
              className="block font-headline text-headline-sm sm:text-headline-md text-on-surface hover:underline truncate"
            >
              <HighlightText text={product.title} query={searchQuery} />
            </Link>
            <p className="font-body text-body-sm text-muted-text mt-1">
              <HighlightText text={product.specs} query={searchQuery} />
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
          <div className="text-left sm:text-right">
            <span className="block font-mono text-headline-sm sm:text-headline-md text-on-surface tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.mrp && (
              <span className="font-mono text-mono-sm text-muted-text line-through tabular-nums">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90 transition-colors"
          >
            Add to Cart
          </button>
        </div>
      </article>
    );
  }

  if (variant === "shop") {
    return (
      <article className="rounded-lg bg-surface border border-outline-variant p-3 sm:p-4 flex flex-col justify-between gap-3 hover:border-deep-charcoal transition-colors h-full group">
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-DEFAULT bg-surface-container">
            <Link href={`/products/${product.slug}`}>
              <img
                src={product.image}
                alt={`${product.brand} ${product.title}`}
                loading="lazy"
                className="w-full h-36 sm:h-44 object-cover group-hover:scale-105 transition-transform duration-card-zoom"
              />
            </Link>
            {displayBadge && (
              <span
                className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full font-label text-[11px] ${
                  product.badgeClass || "bg-tertiary text-on-tertiary"
                }`}
              >
                {displayBadge}
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.title)}
              aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
              className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center transition-colors ${
                isSaved
                  ? "bg-secondary text-on-secondary border-deep-charcoal"
                  : "bg-surface text-on-surface hover:bg-warm-cream"
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
          </div>
          <div>
            <span className="font-label text-label-sm text-muted-text uppercase">
              <HighlightText text={product.brand} query={searchQuery} />
            </span>
            <Link
              href={`/products/${product.slug}`}
              className="block font-headline text-label-lg sm:text-headline-sm text-on-surface mt-0.5 hover:underline"
            >
              <HighlightText text={product.title} query={searchQuery} />
            </Link>
            <p className="font-body text-body-sm text-muted-text mt-1">
              <HighlightText text={product.specs} query={searchQuery} />
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="font-mono text-label-lg sm:text-headline-sm text-on-surface tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.mrp && (
                <span className="font-mono text-mono-sm text-muted-text line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setQuickViewProduct(product)}
              className="font-label text-label-sm text-on-surface underline hidden sm:inline"
            >
              Quick View
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addToCart(product)}
              className="flex-1 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-primary/90 transition-colors"
            >
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => addToCompare(product)}
              aria-label={`Compare ${product.title}`}
              className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center hover:bg-soft-lavender transition-colors shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="h-full rounded-lg bg-surface border border-outline-variant p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-deep-charcoal transition-colors group">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          {displayBadge && (
            <span
              className={`px-2.5 py-1 rounded-full font-label text-label-sm ${
                product.badgeClass || "bg-tertiary text-on-tertiary"
              }`}
            >
              {displayBadge}
            </span>
          )}
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => addToCompare(product)}
              aria-label={`Compare ${product.title}`}
              className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-soft-lavender transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.title)}
              aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                isSaved
                  ? "bg-secondary text-on-secondary border-deep-charcoal"
                  : "border-outline-variant text-on-surface hover:bg-warm-cream"
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="block h-44 sm:h-48 rounded-DEFAULT overflow-hidden bg-surface-container mb-4"
        >
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-card-zoom"
          />
        </Link>

        <span className="font-label text-label-sm text-muted-text uppercase">
          {product.brand} · SAMPLE
        </span>
        <Link
          href={`/products/${product.slug}`}
          className="block font-headline text-headline-sm text-on-surface mt-0.5 hover:underline"
        >
          {product.title}
        </Link>
        <p className="font-body text-body-sm text-muted-text mt-1">{product.specs}</p>
      </div>

      <div className="flex flex-col gap-3 pt-3 border-t border-outline-variant">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-headline-sm text-on-surface tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.mrp && (
              <span className="font-mono text-mono-sm text-muted-text line-through tabular-nums">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>
          <span className="font-label text-label-sm text-on-surface">
            {product.availabilityLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="flex-1 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90 transition-colors"
          >
            Add to Cart
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.title}`}
            className="w-10 h-10 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:border-deep-charcoal transition-colors shrink-0"
          >
            <Eye className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </article>
  );
}
