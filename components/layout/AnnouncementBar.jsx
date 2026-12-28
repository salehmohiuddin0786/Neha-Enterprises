"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ANNOUNCEMENTS } from "@/data/navigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function AnnouncementBar({ text }) {
  const [index, setIndex] = useState(0);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (text || prefersReduced) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 3500);
    return () => clearInterval(id);
  }, [text, prefersReduced]);

  const current = text || ANNOUNCEMENTS[index];

  return (
    <div className="bg-deep-charcoal text-on-deep-charcoal py-2 px-4 sm:px-6">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
          <p className="font-body text-body-sm text-on-deep-charcoal truncate transition-opacity duration-state-change">
            {current}
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-6 shrink-0">
          <Link
            href="/track-order"
            className="font-label text-label-sm text-on-deep-charcoal hover:text-tertiary transition-colors"
          >
            Order Tracking
          </Link>
          <Link
            href="/support"
            className="font-label text-label-sm text-on-deep-charcoal hover:text-tertiary transition-colors"
          >
            Customer Support
          </Link>
        </div>
        <Link
          href="/support"
          className="sm:hidden font-label text-label-sm text-tertiary shrink-0"
        >
          Support
        </Link>
      </div>
    </div>
  );
}
