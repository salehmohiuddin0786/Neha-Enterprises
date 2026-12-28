"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus, Trash2 } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { formatINR } from "@/lib/format";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function CartDrawer() {
  const {
    cartItems,
    selectedCartSummary,
    lastRemovedCartItem,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    undoRemoveFromCart,
    clearBuyNowSession,
  } = useStore();
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 z-50 bg-deep-charcoal/50 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.aside
            id="v3-cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Cart"
            initial={prefersReduced ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReduced ? undefined : { x: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-surface border-l border-outline-variant p-6 flex flex-col justify-between shadow-2xl"
          >
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
                <h3 className="font-headline text-headline-md text-on-surface">
                  Shopping Cart
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  aria-label="Close cart"
                  className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors"
                >
                  <X className="w-[18px] h-[18px]" />
                </button>
              </div>

              {cartItems.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-12">
                  <p className="font-headline text-headline-sm text-on-surface">
                    Your cart is empty
                  </p>
                  <p className="font-body text-body-sm text-muted-text">
                    Add demo electronics to preview cart calculations.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 flex flex-col gap-3 overflow-y-auto pr-1 flex-1">
                  {cartItems.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 flex items-center gap-3"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 rounded-sm object-cover shrink-0 bg-surface"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-label text-label-md text-on-surface truncate">
                          {item.name}
                        </p>
                        <p className="font-mono text-mono-sm text-muted-text tabular-nums">
                          {item.priceLabel || formatINR(item.price)}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="w-6 h-6 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono text-mono-sm tabular-nums w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="w-6 h-6 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 rounded-full text-muted-text hover:text-error hover:bg-surface transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-outline-variant flex flex-col gap-3">
              {lastRemovedCartItem && (
                <button
                  type="button"
                  onClick={undoRemoveFromCart}
                  className="w-full py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm"
                >
                  Undo remove: {lastRemovedCartItem.name}
                </button>
              )}
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-muted-text">
                  Selected Est. Subtotal ({selectedCartSummary.itemCount})
                </span>
                <span className="font-mono text-headline-sm text-on-surface tabular-nums">
                  {formatINR(selectedCartSummary.subtotal)}
                </span>
              </div>
              <p className="font-body text-body-sm text-muted-text">
                Demo cart only — taxes &amp; delivery pending confirmation.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/cart"
                  onClick={() => setIsCartOpen(false)}
                  className="py-3 rounded-full border border-deep-charcoal text-on-surface font-label text-label-md text-center hover:bg-surface-container-high transition-colors"
                >
                  View Cart
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => {
                    clearBuyNowSession();
                    setIsCartOpen(false);
                  }}
                  className="py-3 rounded-full bg-primary text-on-primary font-label text-label-md text-center hover:bg-primary/90 transition-colors"
                >
                  Checkout
                </Link>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
