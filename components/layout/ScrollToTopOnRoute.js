"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Scrolls to top when navigating to a genuinely different route path,
 * while preserving browser scroll behaviour for same-route filter/query changes.
 */
export function ScrollToTopOnRoute() {
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname;
      if (typeof window !== "undefined" && !window.location.hash) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }
  }, [pathname]);

  return null;
}
