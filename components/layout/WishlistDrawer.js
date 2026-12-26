"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { ALL_PRODUCTS } from "@/data/products";
import { formatINR } from "@/lib/format";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function WishlistDrawer() {
  const {
    wishlistIds,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlist,
    addToCart,
  } = useStore();
  const prefersReduced = useReducedMotion();

  const items = wishlistIds
    .map((id) => ALL_PRODUCTS.find((p) => p.id === id || p.slug === id))
    .filter(Boolean);

  return (
    <AnimatePresence>
      {isWishlistOpen && (
        <>
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            onClick={() => setIsWishlistOpen(false)}
            className="fixed inset-0 z-50 bg-deep-charcoal/50 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Wishlist"
            initial={prefersReduced ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReduced ? undefined : { x: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-surface border-l border-outline-variant p-6 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">
                Wishlist ({items.length})
              </h3>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                aria-label="Close wishlist"
                className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface-container-high"
              >
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-12">
                <p className="font-headline text-headline-sm text-on-surface">
                  No saved products
                </p>
                <p className="font-body text-body-sm text-muted-text">
                  Tap the heart icon on any product to save it here.
                </p>
              </div>
            ) : (
              <ul className="mt-4 flex flex-col gap-3 overflow-y-auto flex-1 pr-1">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 flex items-center gap-3"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-14 h-14 rounded-sm object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-label-md text-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="font-mono text-mono-sm text-muted-text tabular-nums">
                        {formatINR(item.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        aria-label={`Move ${item.title} to cart`}
                        className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary/90"
                      >
                        <ShoppingBag className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id, item.title)}
                        aria-label={`Remove ${item.title} from wishlist`}
                        className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/wishlist"
              onClick={() => setIsWishlistOpen(false)}
              className="mt-4 pt-3 w-full py-3 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md text-center hover:opacity-90 transition-opacity"
            >
              Open Full Wishlist
            </Link>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
