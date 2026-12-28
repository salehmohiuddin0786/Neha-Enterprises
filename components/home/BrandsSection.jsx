"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { HOME_BRANDS } from "@/data/categories";

export function BrandsSection() {
  return (
    <section
      id="brands-v3"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-10"
    >
      <ScrollReveal>
        <h2 className="font-display text-headline-md sm:text-headline-lg text-on-surface mb-5 sm:mb-6">
          Brands You Know. Technology You Love.
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {HOME_BRANDS.map((brand) => (
            <Link
              key={brand}
              href={`/search?q=${encodeURIComponent(brand)}`}
              className="rounded-DEFAULT border border-outline-variant py-3.5 sm:py-4 text-center font-headline text-headline-sm text-muted-text hover:text-on-surface hover:border-deep-charcoal transition-colors"
            >
              {brand}
            </Link>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
