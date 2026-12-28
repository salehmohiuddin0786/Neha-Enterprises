"use client";

import { motion } from "framer-motion";
import { REVEAL_VARIANTS } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function ScrollReveal({ children, className = "", delay = 0 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: "some" }}
      variants={{
        hidden: REVEAL_VARIANTS.hidden,
        visible: {
          ...REVEAL_VARIANTS.visible,
          transition: {
            ...REVEAL_VARIANTS.visible.transition,
            delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
