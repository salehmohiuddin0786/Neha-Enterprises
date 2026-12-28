"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const VARIANT_CLASSES = {
  primary: "bg-primary text-on-primary hover:bg-primary/90",
  secondary: "bg-surface border border-deep-charcoal text-on-surface hover:bg-soft-lavender",
  charcoal: "bg-deep-charcoal text-on-deep-charcoal hover:bg-deep-charcoal/90",
  lime: "bg-tertiary text-on-tertiary hover:opacity-90",
  outlineDark: "border border-dark-outline-variant text-on-deep-charcoal hover:border-secondary",
};

export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  onClick,
  ...props
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.button
      type={type}
      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.14 }}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-label transition-colors duration-state-change ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
