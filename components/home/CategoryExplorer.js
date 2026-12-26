"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { HOME_CATEGORIES } from "@/data/categories";

export function CategoryExplorer() {
  return (
    <section
      id="categories-v3"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-14"
    >
      <ScrollReveal>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5 sm:mb-8">
          <div>
            <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              Find Your Kind of Tech.
            </h2>
            <p className="font-body text-body-md sm:text-body-lg text-muted-text mt-1">
              Everything you need, exactly where you need it.
            </p>
          </div>
          <Link
            href="/shop"
            className="font-label text-label-md text-on-surface underline hover:text-primary transition-colors self-start sm:self-auto"
          >
            View All →
          </Link>
        </div>

        {/* Mobile: swipeable horizontal strip | Tablet: 4-col | Desktop: 8-col */}
        <div className="flex sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-2 sm:pb-0">
          {HOME_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className={`group shrink-0 w-28 sm:w-auto rounded-lg ${cat.bgClass} p-3 sm:p-4 flex flex-col items-center text-center gap-2 sm:gap-3 hover:-translate-y-1 transition-transform duration-state-change`}
            >
              <img
                src={cat.image}
                alt={cat.alt}
                className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-DEFAULT group-hover:-translate-y-1 transition-transform duration-card-zoom"
              />
              <span className={`font-headline text-label-sm sm:text-label-lg ${cat.textClass}`}>
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
