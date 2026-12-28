"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/hooks/useStore";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function Toast() {
  const { toastMessage } = useStore();
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          id="v3-toast"
          role="status"
          aria-live="polite"
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: 12 }}
          transition={{ duration: 0.18 }}
          className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 rounded-full bg-deep-charcoal text-on-deep-charcoal border border-dark-outline-variant px-5 py-3 text-center font-label text-label-md shadow-xl"
        >
          {toastMessage}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
