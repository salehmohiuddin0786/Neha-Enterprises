"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trash2, ShoppingBag, Heart, ArrowLeftRight, Plus } from "lucide-react";
import { ALL_PRODUCTS } from "@/data/products";
import { useStore } from "@/hooks/useStore";
import {
  MAX_COMPARE_ITEMS,
  buildComparisonMatrix,
  groupProductsForCompare,
} from "@/lib/compareUtils";
import { formatINR } from "@/lib/format";

export function ComparePageClient() {
  const {
    compareItems,
    wishlistIds,
    addToCompare,
    removeFromCompare,
    replaceCompareItem,
    clearCompare,
    addToCart,
    toggleWishlist,
  } = useStore();

  const [highlightDiff, setHighlightDiff] = useState(true);
  const [onlyDiff, setOnlyDiff] = useState(false);

  const resolvedProducts = useMemo(
    () =>
      compareItems
        .map((item) =>
          ALL_PRODUCTS.find((p) => p.id === item.id || p.slug === item.slug)
        )
        .filter(Boolean),
    [compareItems]
  );

  const categoryGroups = useMemo(
    () => groupProductsForCompare(resolvedProducts),
    [resolvedProducts]
  );

  const availableToAdd = useMemo(
    () =>
      ALL_PRODUCTS.filter(
        (p) => !compareItems.some((c) => c.id === p.id || c.slug === p.slug)
      ),
    [compareItems]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Compare Products</span>
      </nav>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
            <ArrowLeftRight className="w-3.5 h-3.5" />
            UP TO {MAX_COMPARE_ITEMS} PRODUCTS
          </span>
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface mt-2">
            Product Comparison
          </h1>
          <p className="font-body text-body-md text-muted-text mt-1">
            Products are automatically grouped by category so unrelated specifications are never compared side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-outline-variant font-label text-label-sm cursor-pointer">
            <input
              type="checkbox"
              checked={highlightDiff}
              onChange={(e) => setHighlightDiff(e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            Highlight differences
          </label>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-outline-variant font-label text-label-sm cursor-pointer">
            <input
              type="checkbox"
              checked={onlyDiff}
              onChange={(e) => setOnlyDiff(e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            Show only differences
          </label>
          {compareItems.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="px-4 py-2 rounded-full border border-error text-error font-label text-label-sm hover:bg-error hover:text-on-error transition-colors"
            >
              Clear Comparison
            </button>
          )}
        </div>
      </div>

      {/* Add product selector when below limit */}
      {compareItems.length < MAX_COMPARE_ITEMS && (
        <div className="rounded-xl bg-soft-lavender/60 border border-outline-variant p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="font-label text-label-md text-on-surface">
            Add another demo product ({compareItems.length}/{MAX_COMPARE_ITEMS} slots used):
          </span>
          <div className="flex items-center gap-2 flex-1 sm:max-w-sm">
            <label htmlFor="add-compare-select" className="sr-only">
              Select product to add to comparison
            </label>
            <select
              id="add-compare-select"
              defaultValue=""
              onChange={(e) => {
                const prod = ALL_PRODUCTS.find((p) => p.slug === e.target.value);
                if (prod) addToCompare(prod);
                e.target.value = "";
              }}
              className="w-full rounded-full bg-surface border border-outline-variant px-4 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0"
            >
              <option value="" disabled>
                Choose a demo product...
              </option>
              {availableToAdd.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.title} ({p.category})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {resolvedProducts.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <h2 className="font-headline text-headline-md text-on-warm-cream">
            No products in your comparison list
          </h2>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-2">
            Add up to 4 demo products from the catalogue or use the selector above.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 mt-5 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
          >
            <Plus className="w-4 h-4" />
            Browse Catalogue
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {categoryGroups.map((group) => {
            const rows = buildComparisonMatrix(group.items).filter((row) =>
              onlyDiff ? row.differs : true
            );

            return (
              <section
                key={group.categorySlug}
                className="rounded-xl bg-surface border border-outline-variant overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-deep-charcoal text-on-deep-charcoal flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm">
                    {group.categoryName} Group ({group.items.length})
                  </h2>
                  {categoryGroups.length > 1 && (
                    <span className="font-label text-label-sm text-secondary">
                      Isolated group — equivalent specs only
                    </span>
                  )}
                </div>

                {/* Confined horizontal scroll wrapper */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left min-w-[540px]">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container">
                        <th className="p-4 w-44 font-label text-label-sm text-muted-text align-top">
                          Product
                        </th>
                        {group.items.map((product) => {
                          const saved = wishlistIds.includes(product.id);
                          return (
                            <th key={product.id} className="p-4 min-w-[210px] align-top">
                              <div className="flex flex-col gap-2.5">
                                <Link href={`/products/${product.slug}`} className="block w-full max-w-[240px]">
                                  <img
                                    src={product.image}
                                    alt={product.title}
                                    className="w-full h-36 object-cover rounded-DEFAULT bg-surface"
                                  />
                                </Link>
                                <div>
                                  <Link
                                    href={`/products/${product.slug}`}
                                    className="font-headline text-headline-sm text-on-surface hover:text-primary"
                                  >
                                    {product.title}
                                  </Link>
                                  <p className="font-mono text-mono-md text-on-surface tabular-nums mt-0.5">
                                    {formatINR(product.price)}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => addToCart(product)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm"
                                  >
                                    <ShoppingBag className="w-3.5 h-3.5" />
                                    Add
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleWishlist(product.id, product.title)}
                                    aria-label={`Save ${product.title} to wishlist`}
                                    className={`w-8 h-8 rounded-full border flex items-center justify-center ${
                                      saved
                                        ? "bg-secondary border-deep-charcoal text-on-secondary"
                                        : "border-outline-variant text-on-surface"
                                    }`}
                                  >
                                    <Heart className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeFromCompare(product.id)}
                                    aria-label={`Remove ${product.title} from comparison`}
                                    className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-error"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <select
                                  aria-label={`Replace ${product.title}`}
                                  defaultValue=""
                                  onChange={(e) => {
                                    const replacement = ALL_PRODUCTS.find(
                                      (p) => p.slug === e.target.value
                                    );
                                    if (replacement) replaceCompareItem(product.id, replacement);
                                    e.target.value = "";
                                  }}
                                  className="rounded-full bg-surface border border-outline-variant px-2.5 py-1 text-xs focus:ring-0"
                                >
                                  <option value="" disabled>
                                    Replace product...
                                  </option>
                                  {availableToAdd.map((p) => (
                                    <option key={p.id} value={p.slug}>
                                      {p.title}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={group.items.length + 1}
                            className="p-6 text-center font-body text-body-sm text-muted-text"
                          >
                            No differing specifications found in this group.
                          </td>
                        </tr>
                      ) : (
                        rows.map((row) => (
                          <tr
                            key={row.key}
                            className={`border-t border-outline-variant/70 ${
                              highlightDiff && row.differs ? "bg-warm-cream/70" : ""
                            }`}
                          >
                            <td className="p-4 font-label text-label-sm text-muted-text">
                              {row.label}
                              {row.differs && highlightDiff && (
                                <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-primary align-middle" />
                              )}
                            </td>
                            {row.values.map((val, idx) => (
                              <td
                                key={`${row.key}-${idx}`}
                                className="p-4 font-body text-body-sm text-on-surface"
                              >
                                {val}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
