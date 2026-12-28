"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { formatINR } from "@/lib/format";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          id="qv-modal"
          role="dialog"
          aria-modal="true"
          aria-label={quickViewProduct.title}
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          onClick={() => setQuickViewProduct(null)}
          className="fixed inset-0 z-50 bg-deep-charcoal/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-xl bg-surface border border-outline-variant p-5 sm:p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-headline text-headline-md text-on-surface">
                {quickViewProduct.title}
              </h3>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close quick view"
                className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center shrink-0 hover:bg-surface-container-high"
              >
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>
            <img
              src={quickViewProduct.image}
              alt={quickViewProduct.title}
              className="w-full h-52 sm:h-56 object-cover rounded-lg bg-surface-container"
            />
            <p className="font-mono text-headline-sm text-on-surface tabular-nums">
              {formatINR(quickViewProduct.price)} (Sample)
            </p>
            <p className="font-body text-body-md text-muted-text">
              {quickViewProduct.quickViewDesc || quickViewProduct.specs}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  addToCart(quickViewProduct);
                  setQuickViewProduct(null);
                }}
                className="flex-1 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary/90 transition-colors"
              >
                Add to Cart
              </button>
              <Link
                href={`/products/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="px-5 py-3 rounded-full border border-deep-charcoal font-label text-label-lg text-on-surface text-center hover:bg-soft-lavender transition-colors"
              >
                Full Details
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
