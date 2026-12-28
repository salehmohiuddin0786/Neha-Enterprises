"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/hooks/useStore";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function CompareTray() {
  const { compareItems, isCompareOpen, setIsCompareOpen, clearCompare } =
    useStore();
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {isCompareOpen && compareItems.length > 0 && (
        <motion.div
          id="compare-tray"
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: 24 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-2xl rounded-lg sm:rounded-full bg-deep-charcoal text-on-deep-charcoal border border-dark-outline-variant px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xl"
        >
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {compareItems.map((item) => (
              <span
                key={item.id}
                className="px-3 py-1 rounded-full bg-dark-surface-container font-label text-label-sm truncate max-w-[160px]"
              >
                {item.name}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <Link
              href="/compare"
              onClick={() => setIsCompareOpen(false)}
              className="px-4 py-1.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm hover:opacity-90 transition-opacity"
            >
              Compare Now
            </Link>
            <button
              type="button"
              onClick={clearCompare}
              className="font-label text-label-sm text-secondary hover:text-on-deep-charcoal transition-colors"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={() => setIsCompareOpen(false)}
              className="font-label text-label-sm text-muted-text hover:text-on-deep-charcoal transition-colors"
              aria-label="Hide compare tray"
            >
              Hide
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
